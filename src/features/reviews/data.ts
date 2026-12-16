import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { AnnotationStatus, AssetStatus, ProjectMemberRole, ProjectStatus } from "@/types";
import type { ReviewItem, ReviewerAnnotation, ReviewerComment, ReviewerData, ReviewerDecision, ReviewerVersion } from "./types";
import { isAssetVisibleInReviewInbox } from "./visibility";

const bucket = "frame-assets";

export async function getReviewerData(assetId: string): Promise<ReviewerData | null> {
  const supabase = await createClient();
  const { data: assetRaw, error: assetError } = await supabase.from("assets").select("id,project_id,name,category,status,current_version_id").eq("id", assetId).maybeSingle();
  if (assetError) throw new Error("No se pudo buscar el Asset del Reviewer.");
  if (!assetRaw) return null;
  const asset = assetRaw as { id: string; project_id: string; name: string; category: string | null; status: AssetStatus; current_version_id: string | null };
  const [projectResult, assetsResult, versionsResult, annotationsResult, decisionsResult, memberResult, signedUser] = await Promise.all([
    supabase.from("projects").select("id,name,description,status,due_date,workspace_id").eq("id", asset.project_id).maybeSingle(),
    supabase.from("assets").select("id,name,category,status").eq("project_id", asset.project_id).order("created_at"),
    supabase.from("asset_versions").select("id,version_number,file_name,version_note,storage_path,mime_type,file_size,width,height").eq("asset_id", assetId).order("version_number", { ascending: false }),
    supabase.from("annotations").select("id,version_id,x,y,status,created_by,created_at").eq("asset_id", assetId).order("created_at"),
    supabase.from("review_decisions").select("id,version_id,user_id,decision,note,created_at").eq("asset_id", assetId).order("created_at", { ascending: false }),
    supabase.from("project_members").select("id", { count: "exact", head: true }).eq("project_id", asset.project_id),
    supabase.auth.getUser(),
  ]);
  if (projectResult.error || assetsResult.error || versionsResult.error || annotationsResult.error || decisionsResult.error) throw new Error("No se pudieron cargar los datos del Reviewer.");
  if (!projectResult.data) return null;
  const project = projectResult.data as { id: string; name: string; description: string | null; status: ProjectStatus; due_date: string | null; workspace_id: string };
  const assetRows = (assetsResult.data ?? []) as { id: string; name: string; category: string | null; status: AssetStatus }[];
  const versionRows = (versionsResult.data ?? []) as { id: string; version_number: number; file_name: string; version_note: string | null; storage_path: string; mime_type: string; file_size: number; width: number | null; height: number | null }[];
  const annotationRows = (annotationsResult.data ?? []) as { id: string; version_id: string; x: number; y: number; status: AnnotationStatus; created_by: string; created_at: string }[];
  const decisionRows = (decisionsResult.data ?? []) as { id: string; version_id: string; user_id: string; decision: ReviewerDecision["decision"]; note: string | null; created_at: string }[];
  const annotationIds = annotationRows.map((row) => row.id);
  const commentsResult = annotationIds.length
    ? await supabase.from("annotation_comments").select("id,annotation_id,author_id,body,created_at").in("annotation_id", annotationIds).order("created_at")
    : { data: [] };
  if ("error" in commentsResult && commentsResult.error) throw new Error("No se pudo cargar el feedback del Reviewer.");
  const commentRowsRaw = commentsResult.data;
  const commentsRaw = (commentRowsRaw ?? []) as { id: string; annotation_id: string; author_id: string; body: string; created_at: string }[];
  const profileIds = [...new Set([...annotationRows.map((row) => row.created_by), ...commentsRaw.map((row) => row.author_id), ...decisionRows.map((row) => row.user_id)])];
  const profilesResult = profileIds.length ? await supabase.from("profiles").select("id,full_name").in("id", profileIds) : { data: [] };
  if ("error" in profilesResult && profilesResult.error) throw new Error("No se pudieron cargar los autores del feedback.");
  const profilesRaw = profilesResult.data;
  const profiles = new Map(((profilesRaw ?? []) as { id: string; full_name: string }[]).map((row) => [row.id, row.full_name]));
  const commentsByAnnotation = new Map<string, ReviewerComment[]>();
  for (const row of commentsRaw) {
    const list = commentsByAnnotation.get(row.annotation_id) ?? [];
    list.push({ id: row.id, authorName: profiles.get(row.author_id) ?? "Frame Studio user", body: row.body, createdAt: row.created_at });
    commentsByAnnotation.set(row.annotation_id, list);
  }
  const annotations: ReviewerAnnotation[] = annotationRows.map((row) => ({
    id: row.id, versionId: row.version_id, x: Number(row.x), y: Number(row.y), status: row.status,
    authorName: profiles.get(row.created_by) ?? "Frame Studio user", createdAt: row.created_at,
    comments: commentsByAnnotation.get(row.id) ?? [],
  }));
  const versions: ReviewerVersion[] = await Promise.all(versionRows.map(async (row) => {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(row.storage_path, 60 * 60);
    if (error) throw new Error("No se pudieron cargar los archivos del Reviewer.");
    return { id: row.id, versionNumber: row.version_number, fileName: row.file_name, versionNote: row.version_note, mimeType: row.mime_type, fileSize: Number(row.file_size), width: row.width, height: row.height, imageUrl: data?.signedUrl ?? "" };
  }));
  const versionNumberById = new Map(versionRows.map((row) => [row.id, row.version_number]));
  const decisions: ReviewerDecision[] = decisionRows.map((row) => ({
    id: row.id,
    decision: row.decision,
    versionNumber: versionNumberById.get(row.version_id) ?? null,
    authorName: profiles.get(row.user_id) ?? "Frame Studio user",
    note: row.note,
    createdAt: row.created_at,
  }));
  const counts = new Map<string, number>();
  const [assetVersionsResult, projectAnnotationsResult] = await Promise.all([
    assetRows.length
      ? supabase.from("asset_versions").select("asset_id").in("asset_id", assetRows.map((item) => item.id))
      : Promise.resolve({ data: [], error: null }),
    assetRows.length
      ? supabase.from("annotations").select("id,asset_id").in("asset_id", assetRows.map((item) => item.id))
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (assetVersionsResult.error) throw new Error("No se pudieron cargar los Assets del Reviewer.");
  for (const row of assetVersionsResult.data ?? []) {
    counts.set(row.asset_id, (counts.get(row.asset_id) ?? 0) + 1);
  }
  if (projectAnnotationsResult.error) throw new Error("No se pudieron cargar los comentarios de los Assets.");
  const projectAnnotations = (projectAnnotationsResult.data ?? []) as { id: string; asset_id: string }[];
  const commentCountByAsset = new Map<string, number>();
  if (projectAnnotations.length) {
    const projectCommentsResult = await supabase
      .from("annotation_comments")
      .select("annotation_id")
      .in("annotation_id", projectAnnotations.map((annotation) => annotation.id));
    if (projectCommentsResult.error) throw new Error("No se pudieron cargar los comentarios de los Assets.");
    const assetIdByAnnotationId = new Map(projectAnnotations.map((annotation) => [annotation.id, annotation.asset_id]));
    for (const comment of projectCommentsResult.data ?? []) {
      const assetId = assetIdByAnnotationId.get(comment.annotation_id);
      if (assetId) commentCountByAsset.set(assetId, (commentCountByAsset.get(assetId) ?? 0) + 1);
    }
  }
  const assets = assetRows.map((row) => ({
    ...row,
    versionCount: counts.get(row.id) ?? 0,
    commentCount: commentCountByAsset.get(row.id) ?? 0,
  }));
  const selectedAsset = assets.find((row) => row.id === assetId);
  if (!selectedAsset) return null;
  const userId = signedUser.data.user?.id;
  let canReview = false;
  let canManage = false;
  if (userId) {
    const [userProjectRole, userAssetAssignment, userWorkspaceRole] = await Promise.all([
      supabase.from("project_members").select("role").eq("project_id", asset.project_id).eq("user_id", userId).maybeSingle(),
      supabase.from("asset_reviewers").select("id").eq("asset_id", assetId).eq("user_id", userId).maybeSingle(),
      supabase.from("workspace_members").select("role").eq("workspace_id", project.workspace_id).eq("user_id", userId).maybeSingle(),
    ]);
    if (userProjectRole.error || userAssetAssignment.error || userWorkspaceRole.error) {
      throw new Error("No se pudieron comprobar los permisos del Reviewer.");
    }
    canReview = userProjectRole.data?.role === "reviewer" || userProjectRole.data?.role === "client" || Boolean(userAssetAssignment.data);
    canManage = userWorkspaceRole.data?.role === "owner" || userWorkspaceRole.data?.role === "member" || userProjectRole.data?.role === "owner" || userProjectRole.data?.role === "creative";
  }
  return {
    project: { id: project.id, name: project.name, description: project.description, status: project.status, dueDate: project.due_date },
    assets, asset: selectedAsset, currentVersionId: asset.current_version_id, versions, annotations, decisions, memberCount: memberResult.count ?? 0, canReview, canManage,
  };
}

export async function getReviews(): Promise<ReviewItem[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data: projectRows, error: projectsError } = await supabase
    .from("projects")
    .select("id,name")
    .eq("status", "active");
  if (projectsError) throw new Error("No se pudieron cargar los Projects de Reviews.");
  const projects = (projectRows ?? []) as { id: string; name: string }[];
  if (!projects.length) return [];

  const { data: assetRows, error: assetsError } = await supabase
    .from("assets")
    .select("id,project_id,name,status,current_version_id,updated_at")
    .in("project_id", projects.map((project) => project.id))
    .in("status", ["ready_for_review", "in_review", "changes_requested"])
    .order("updated_at", { ascending: false });
  if (assetsError) throw new Error("No se pudieron cargar los Assets de Reviews.");
  const allRows = (assetRows ?? []) as { id: string; project_id: string; name: string; status: ReviewItem["status"]; current_version_id: string | null; updated_at: string }[];
  const [projectAssignmentsResult, reviewerAssignmentsResult] = await Promise.all([
    supabase.from("project_members").select("project_id,role").eq("user_id", user.id).in("project_id", projects.map((project) => project.id)),
    supabase.from("asset_reviewers").select("asset_id").eq("user_id", user.id),
  ]);
  if (projectAssignmentsResult.error || reviewerAssignmentsResult.error) {
    throw new Error("No se pudieron cargar las asignaciones de Reviews.");
  }
  const projectRoleById = new Map(((projectAssignmentsResult.data ?? []) as { project_id: string; role: ProjectMemberRole }[]).map((row) => [row.project_id, row.role]));
  const assignedAssetIds = new Set(((reviewerAssignmentsResult.data ?? []) as { asset_id: string }[]).map((row) => row.asset_id));
  const rows = allRows.filter((row) => isAssetVisibleInReviewInbox(
    row.status,
    projectRoleById.get(row.project_id),
    assignedAssetIds.has(row.id),
  ));
  if (!rows.length) return [];

  const currentVersionIds = rows.map((row) => row.current_version_id).filter((id): id is string => Boolean(id));
  const [versionsResult, annotationsResult] = await Promise.all([
    currentVersionIds.length ? supabase.from("asset_versions").select("id,version_number,storage_path").in("id", currentVersionIds) : Promise.resolve({ data: [], error: null }),
    currentVersionIds.length ? supabase.from("annotations").select("version_id").in("version_id", currentVersionIds).eq("status", "open") : Promise.resolve({ data: [], error: null }),
  ]);
  if (versionsResult.error || annotationsResult.error) throw new Error("No se pudieron cargar los metadatos de Reviews.");

  const versionById = new Map<string, { versionNumber: number; storagePath: string }>();
  for (const version of (versionsResult.data ?? []) as { id: string; version_number: number; storage_path: string }[]) {
    versionById.set(version.id, { versionNumber: version.version_number, storagePath: version.storage_path });
  }
  const openCounts = new Map<string, number>();
  for (const annotation of (annotationsResult.data ?? []) as { version_id: string }[]) openCounts.set(annotation.version_id, (openCounts.get(annotation.version_id) ?? 0) + 1);
  const imageByVersionId = new Map<string, string | null>(await Promise.all([...versionById].map(async ([id, version]) => {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(version.storagePath, 60 * 60);
    return [id, error ? null : data.signedUrl] as const;
  })));
  const projectById = new Map(projects.map((project) => [project.id, project.name]));

  return rows.map((row) => {
    const version = row.current_version_id ? versionById.get(row.current_version_id) : undefined;
    return {
      id: row.id,
      name: row.name,
      projectId: row.project_id,
      projectName: projectById.get(row.project_id) ?? "Project",
      status: row.status,
      versionNumber: version?.versionNumber ?? null,
      thumbnailUrl: row.current_version_id ? imageByVersionId.get(row.current_version_id) ?? null : null,
      openAnnotationsCount: row.current_version_id ? openCounts.get(row.current_version_id) ?? 0 : 0,
      updatedAt: row.updated_at,
    };
  });
}
