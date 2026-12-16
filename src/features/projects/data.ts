import "server-only";

import type { AssetStatus, ProjectCardData, ProjectCategory, ProjectStatus } from "@/types";
import type { ProjectAssetSummary, ProjectDetailData, ProjectMemberSummary, WorkspaceMemberOption } from "./types";

import { createClient } from "@/lib/supabase/server";

const projectColumns =
  "id, workspace_id, name, description, category, status, due_date, created_by, created_at, updated_at";

type ProjectRow = {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  category: ProjectCategory | null;
  status: ProjectStatus;
  due_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

type AssetStatusRow = { project_id: string; status: AssetStatus; current_version_id: string | null };
type ProjectMemberRow = { project_id: string; user_id: string };
type ProjectAssetRow = {
  id: string;
  name: string;
  category: string | null;
  status: AssetStatus;
  current_version_id: string | null;
  updated_at: string;
};
type WorkspaceMembershipRow = { workspace_id: string; user_id: string; role: WorkspaceMemberOption["workspaceRole"] };

async function loadWorkspaceMemberOptions(workspaceId: string): Promise<WorkspaceMemberOption[]> {
  const supabase = await createClient();
  const { data: memberships, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id,user_id,role")
    .eq("workspace_id", workspaceId)
    .order("created_at");
  if (membershipError) throw new Error("No se pudieron cargar los miembros del Workspace.");

  const rows = (memberships ?? []) as WorkspaceMembershipRow[];
  const userIds = rows.map((row) => row.user_id);
  const { data: profiles, error: profilesError } = userIds.length
    ? await supabase.from("profiles").select("id,full_name").in("id", userIds)
    : { data: [], error: null };
  if (profilesError) throw new Error("No se pudieron cargar los perfiles del Workspace.");
  const profileById = new Map(((profiles ?? []) as { id: string; full_name: string }[]).map((profile) => [profile.id, profile.full_name]));
  return rows.map((row) => ({ id: row.user_id, fullName: profileById.get(row.user_id) || "Workspace member", workspaceRole: row.role }));
}

export async function getWorkspaceMemberOptions(): Promise<WorkspaceMemberOption[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("workspace_members")
    .select("workspace_id,user_id,role,created_at")
    .eq("user_id", user.id)
    .in("role", ["owner", "member"])
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("No se pudo determinar el Workspace actual.");
  return data ? loadWorkspaceMemberOptions(data.workspace_id) : [];
}

function mapProject(
  row: ProjectRow,
  assetRows: AssetStatusRow[],
  memberRows: ProjectMemberRow[],
): ProjectCardData {
  const projectAssets = assetRows.filter((asset) => asset.project_id === row.id);
  const assetCountsByStatus: Record<AssetStatus, number> = {
    draft: 0,
    ready_for_review: 0,
    in_review: 0,
    changes_requested: 0,
    approved: 0,
  };
  for (const asset of projectAssets) assetCountsByStatus[asset.status] += 1;

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    description: row.description,
    category: row.category,
    status: row.status,
    dueDate: row.due_date,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    assetsCount: projectAssets.length,
    assetsInReviewCount: assetCountsByStatus.in_review,
    assetCountsByStatus,
    membersCount: memberRows.filter((member) => member.project_id === row.id).length,
    previewUrl: null,
  };
}

async function getProjectRows() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error("No se pudieron cargar los Projects.");
  }

  return (data ?? []) as ProjectRow[];
}

async function addProjectSummaries(rows: ProjectRow[]): Promise<ProjectCardData[]> {
  if (rows.length === 0) return [];

  const supabase = await createClient();
  const ids = rows.map((row) => row.id);
  const [assetsResult, membersResult] = await Promise.all([
    supabase.from("assets").select("project_id,status,current_version_id,updated_at").in("project_id", ids).order("updated_at", { ascending: false }),
    supabase.from("project_members").select("project_id,user_id").in("project_id", ids),
  ]);

  if (assetsResult.error || membersResult.error) {
    throw new Error("No se pudieron cargar los resúmenes de Projects.");
  }

  const assets = (assetsResult.data ?? []) as (AssetStatusRow & { updated_at: string })[];
  const members = (membersResult.data ?? []) as ProjectMemberRow[];
  const previewAssetByProject = new Map<string, string>();
  for (const asset of assets) {
    if (asset.current_version_id && !previewAssetByProject.has(asset.project_id)) {
      previewAssetByProject.set(asset.project_id, asset.current_version_id);
    }
  }
  const previewVersionIds = [...previewAssetByProject.values()];
  const previewVersionsResult = previewVersionIds.length
    ? await supabase.from("asset_versions").select("id,storage_path").in("id", previewVersionIds)
    : { data: [], error: null };
  if (previewVersionsResult.error) throw new Error("No se pudieron cargar las portadas de Projects.");
  const previewVersionById = new Map(((previewVersionsResult.data ?? []) as { id: string; storage_path: string }[]).map((version) => [version.id, version.storage_path]));
  const previewUrlByProject = new Map<string, string | null>(await Promise.all([...previewAssetByProject].map(async ([projectId, versionId]) => {
    const storagePath = previewVersionById.get(versionId);
    if (!storagePath) return [projectId, null] as const;
    const { data, error } = await supabase.storage.from("frame-assets").createSignedUrl(storagePath, 3600);
    return [projectId, error ? null : data.signedUrl] as const;
  })));
  const memberIds = [...new Set(members.map((member) => member.user_id))];
  const profilesResult = memberIds.length
    ? await supabase.from("profiles").select("id,full_name").in("id", memberIds)
    : { data: [], error: null };
  if (profilesResult.error) throw new Error("No se pudieron cargar los miembros de Projects.");
  const profileById = new Map(((profilesResult.data ?? []) as { id: string; full_name: string }[]).map((profile) => [profile.id, profile.full_name]));

  return rows.map((row) => {
    const projectMembers = members.filter((member) => member.project_id === row.id);
    const memberPreviews = projectMembers.slice(0, 3).flatMap((member) => {
      const fullName = profileById.get(member.user_id);
      return fullName ? [{ id: member.user_id, fullName, initials: getInitials(fullName) }] : [];
    });
    return {
      ...mapProject(row, assets, members),
      memberPreviews,
      previewUrl: previewUrlByProject.get(row.id) ?? null,
    };
  });
}

function getInitials(fullName: string) {
  return fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "FS";
}

export async function getProjects(): Promise<ProjectCardData[]> {
  return addProjectSummaries(await getProjectRows());
}

export async function getProject(projectId: string): Promise<ProjectDetailData | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    throw new Error("No se pudo cargar el Project.");
  }

  if (!data) return null;
  const [project] = await addProjectSummaries([data as ProjectRow]);
  if (!project) return null;

  const { data: assetRows, error: assetsError } = await supabase
    .from("assets")
    .select("id,name,category,status,current_version_id,updated_at")
    .eq("project_id", projectId)
    .order("updated_at", { ascending: false });

  if (assetsError) throw new Error("No se pudieron cargar los Assets del Project.");

  const rows = (assetRows ?? []) as ProjectAssetRow[];
  const assetIds = rows.map((asset) => asset.id);
  const [versionsResult, annotationsResult] = await Promise.all([
    assetIds.length
      ? supabase.from("asset_versions").select("id,asset_id,version_number,file_name,mime_type,file_size,width,height,storage_path").in("asset_id", assetIds).order("version_number", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    assetIds.length
      ? supabase.from("annotations").select("asset_id,version_id").in("asset_id", assetIds).eq("status", "open")
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (versionsResult.error || annotationsResult.error) {
    throw new Error("No se pudo cargar el resumen de Assets del Project.");
  }

  const workspaceMembers = await loadWorkspaceMemberOptions(data.workspace_id);
  const [projectMembersResult, assetReviewersResult] = await Promise.all([
    supabase.from("project_members").select("user_id,role").eq("project_id", projectId).order("created_at"),
    assetIds.length
      ? supabase.from("asset_reviewers").select("asset_id,user_id").in("asset_id", assetIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (projectMembersResult.error || assetReviewersResult.error) throw new Error("No se pudieron cargar los asignados del Project.");
  const workspaceMemberById = new Map(workspaceMembers.map((member) => [member.id, member]));
  const projectMemberRows = (projectMembersResult.data ?? []) as { user_id: string; role: ProjectMemberSummary["role"] }[];
  const members: ProjectMemberSummary[] = projectMemberRows.map((row) => ({
    userId: row.user_id,
    fullName: workspaceMemberById.get(row.user_id)?.fullName ?? "Workspace member",
    role: row.role,
  }));
  const reviewersByAssetId = new Map<string, { id: string; fullName: string }[]>();
  for (const row of (assetReviewersResult.data ?? []) as { asset_id: string; user_id: string }[]) {
    const list = reviewersByAssetId.get(row.asset_id) ?? [];
    const member = workspaceMemberById.get(row.user_id);
    if (member) list.push({ id: member.id, fullName: member.fullName });
    reviewersByAssetId.set(row.asset_id, list);
  }

  const versions = (versionsResult.data ?? []) as {
    id: string; asset_id: string; version_number: number; file_name: string; mime_type: string;
    file_size: number; width: number | null; height: number | null; storage_path: string;
  }[];
  const annotations = (annotationsResult.data ?? []) as { asset_id: string; version_id: string }[];
  const signedUrls = await Promise.all(versions.map(async (version) => {
    const { data } = await supabase.storage.from("frame-assets").createSignedUrl(version.storage_path, 3600);
    return [version.id, data?.signedUrl ?? null] as const;
  }));
  const signedUrlByVersionId = new Map(signedUrls);
  const assets: ProjectAssetSummary[] = rows.map((asset) => {
    const assetVersions = versions.filter((version) => version.asset_id === asset.id);
    const currentVersion = assetVersions.find((version) => version.id === asset.current_version_id);
    const mapVersion = (version: (typeof versions)[number]) => ({
      id: version.id,
      versionNumber: version.version_number,
      fileName: version.file_name,
      mimeType: version.mime_type,
      fileSize: version.file_size,
      width: version.width,
      height: version.height,
      thumbnailUrl: signedUrlByVersionId.get(version.id) ?? null,
      openAnnotationsCount: annotations.filter((annotation) => annotation.version_id === version.id).length,
    });
    return {
      id: asset.id,
      name: asset.name,
      category: asset.category,
      status: asset.status,
      currentVersionId: currentVersion?.id ?? null,
      versionNumber: currentVersion?.version_number ?? null,
      fileName: currentVersion?.file_name ?? null,
      mimeType: currentVersion?.mime_type ?? null,
      fileSize: currentVersion?.file_size ?? null,
      width: currentVersion?.width ?? null,
      height: currentVersion?.height ?? null,
      thumbnailUrl: currentVersion ? signedUrlByVersionId.get(currentVersion.id) ?? null : null,
      versions: assetVersions.map(mapVersion),
      openAnnotationsCount: annotations.filter((annotation) => annotation.version_id === currentVersion?.id).length,
      updatedAt: asset.updated_at,
      reviewers: reviewersByAssetId.get(asset.id) ?? [],
    };
  });

  return { project, assets, members, workspaceMembers };
}
