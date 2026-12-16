import "server-only";

import type { ActivityEventType, AssetStatus, ProjectStatus } from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface AttentionAsset {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  status: Extract<AssetStatus, "ready_for_review" | "in_review" | "changes_requested">;
  versionNumber: number | null;
  thumbnailUrl: string | null;
  openAnnotationsCount: number;
  updatedAt: string;
  href: string;
}

export interface DashboardOverviewData {
  activeProjects: number;
  readyForReview: number;
  changesRequested: number;
  approvedThisWeek: number;
}

export interface DashboardActivityItem {
  id: string;
  actorName: string;
  action: string;
  targetName: string;
  projectName: string | null;
  href: string;
  createdAt: string;
}

export interface DashboardData {
  overview: DashboardOverviewData;
  periodLabel: string;
  attentionAssets: AttentionAsset[];
  recentActivity: DashboardActivityItem[];
}

type ProjectRow = { id: string; name: string; status: ProjectStatus };
type AssetRow = {
  id: string;
  project_id: string;
  name: string;
  status: AssetStatus;
  current_version_id: string | null;
  updated_at: string;
};
type VersionRow = { id: string; asset_id: string; version_number: number; storage_path: string };
type ActivityRow = {
  id: string;
  project_id: string | null;
  asset_id: string | null;
  actor_id: string;
  type: ActivityEventType;
  created_at: string;
};

const emptyDashboard: DashboardData = {
  overview: { activeProjects: 0, readyForReview: 0, changesRequested: 0, approvedThisWeek: 0 },
  periodLabel: getCurrentWeekLabel(),
  attentionAssets: [],
  recentActivity: [],
};

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return emptyDashboard;

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (membershipError) throw new Error("No se pudo determinar el Workspace del Dashboard.");
  if (!membership) return emptyDashboard;

  const workspaceId = membership.workspace_id;
  const [projectsResult, eventResult] = await Promise.all([
    supabase.from("projects").select("id,name,status").eq("workspace_id", workspaceId).order("updated_at", { ascending: false }),
    supabase.from("activity_events").select("id,project_id,asset_id,actor_id,type,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(8),
  ]);
  if (projectsResult.error || eventResult.error) throw new Error("No se pudieron cargar los datos del Dashboard.");

  const projects = (projectsResult.data ?? []) as ProjectRow[];
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const projectIds = projects.map((project) => project.id);
  const [assetResult, projectAssignmentsResult, reviewerAssignmentsResult] = await Promise.all([
    projectIds.length
      ? supabase.from("assets").select("id,project_id,name,status,current_version_id,updated_at").in("project_id", projectIds)
      : Promise.resolve({ data: [], error: null }),
    projectIds.length
      ? supabase.from("project_members").select("project_id,role").eq("user_id", user.id).in("project_id", projectIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("asset_reviewers").select("asset_id").eq("user_id", user.id),
  ]);
  if (assetResult.error || projectAssignmentsResult.error || reviewerAssignmentsResult.error) {
    throw new Error("No se pudieron cargar los Assets y asignaciones del Dashboard.");
  }

  const assets = (assetResult.data ?? []) as AssetRow[];
  const projectRoles = new Map(((projectAssignmentsResult.data ?? []) as { project_id: string; role: string }[]).map((row) => [row.project_id, row.role]));
  const assignedAssetIds = new Set(((reviewerAssignmentsResult.data ?? []) as { asset_id: string }[]).map((row) => row.asset_id));
  const activeProjectIds = new Set(projects.filter((project) => project.status === "active").map((project) => project.id));
  const attentionRows = assets.filter((asset) => activeProjectIds.has(asset.project_id) && isAssignedForAttention(asset, projectRoles.get(asset.project_id), assignedAssetIds));
  const attentionVersionIds = attentionRows.map((asset) => asset.current_version_id).filter((id): id is string => Boolean(id));

  const [versionResult, annotationResult, approvedResult] = await Promise.all([
    attentionVersionIds.length
      ? supabase.from("asset_versions").select("id,asset_id,version_number,storage_path").in("id", attentionVersionIds)
      : Promise.resolve({ data: [], error: null }),
    attentionVersionIds.length
      ? supabase.from("annotations").select("version_id").in("version_id", attentionVersionIds).eq("status", "open")
      : Promise.resolve({ data: [], error: null }),
    assets.length
      ? supabase.from("review_decisions").select("id").in("asset_id", assets.map((asset) => asset.id)).eq("decision", "approved").gte("created_at", getStartOfCurrentWeek().toISOString())
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (versionResult.error || annotationResult.error || approvedResult.error) throw new Error("No se pudieron cargar los resúmenes del Dashboard.");

  const versions = (versionResult.data ?? []) as VersionRow[];
  const versionById = new Map(versions.map((version) => [version.id, version]));
  const openAnnotationsByVersion = new Map<string, number>();
  for (const annotation of (annotationResult.data ?? []) as { version_id: string }[]) {
    openAnnotationsByVersion.set(annotation.version_id, (openAnnotationsByVersion.get(annotation.version_id) ?? 0) + 1);
  }

  const signedThumbnails = await Promise.all(versions.map(async (version) => {
    const { data, error } = await supabase.storage.from("frame-assets").createSignedUrl(version.storage_path, 3600);
    return [version.id, error ? null : data.signedUrl] as const;
  }));
  const thumbnailByVersion = new Map(signedThumbnails);

  const attentionAssets = attentionRows
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    .map((asset): AttentionAsset => {
      const version = asset.current_version_id ? versionById.get(asset.current_version_id) : undefined;
      return {
        id: asset.id,
        name: asset.name,
        projectId: asset.project_id,
        projectName: projectById.get(asset.project_id)?.name ?? "Project",
        status: asset.status as AttentionAsset["status"],
        versionNumber: version?.version_number ?? null,
        thumbnailUrl: asset.current_version_id ? thumbnailByVersion.get(asset.current_version_id) ?? null : null,
        openAnnotationsCount: asset.current_version_id ? openAnnotationsByVersion.get(asset.current_version_id) ?? 0 : 0,
        updatedAt: asset.updated_at,
        href: asset.status === "changes_requested" ? `/projects/${asset.project_id}` : `/assets/${asset.id}`,
      };
    });

  const activityRows = (eventResult.data ?? []) as ActivityRow[];
  const activityAssetIds = [...new Set(activityRows.map((event) => event.asset_id).filter((id): id is string => Boolean(id)))];
  const activityActorIds = [...new Set(activityRows.map((event) => event.actor_id))];
  const [activityAssetsResult, profilesResult] = await Promise.all([
    activityAssetIds.length
      ? supabase.from("assets").select("id,name,project_id").in("id", activityAssetIds)
      : Promise.resolve({ data: [], error: null }),
    activityActorIds.length
      ? supabase.from("profiles").select("id,full_name").in("id", activityActorIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (activityAssetsResult.error || profilesResult.error) throw new Error("No se pudo cargar la actividad reciente.");
  const activityAssetById = new Map(((activityAssetsResult.data ?? []) as { id: string; name: string; project_id: string }[]).map((asset) => [asset.id, asset]));
  const actorNames = new Map(((profilesResult.data ?? []) as { id: string; full_name: string }[]).map((profile) => [profile.id, profile.full_name]));
  const recentActivity = activityRows.map((event) => {
    const project = event.project_id ? projectById.get(event.project_id) : undefined;
    const asset = event.asset_id ? activityAssetById.get(event.asset_id) : undefined;
    return {
      id: event.id,
      actorName: actorNames.get(event.actor_id) || "Workspace member",
      action: activityAction(event.type),
      targetName: asset?.name ?? project?.name ?? "Project activity",
      projectName: project?.name ?? (asset ? projectById.get(asset.project_id)?.name ?? null : null),
      href: activityHref(event.type, event.project_id, event.asset_id),
      createdAt: event.created_at,
    };
  });

  return {
    overview: {
      activeProjects: projects.filter((project) => project.status === "active").length,
      readyForReview: assets.filter((asset) => activeProjectIds.has(asset.project_id) && asset.status === "ready_for_review").length,
      changesRequested: assets.filter((asset) => activeProjectIds.has(asset.project_id) && asset.status === "changes_requested").length,
      approvedThisWeek: approvedResult.data?.length ?? 0,
    },
    periodLabel: getCurrentWeekLabel(),
    attentionAssets,
    recentActivity,
  };
}

function isAssignedForAttention(asset: AssetRow, role: string | undefined, assignedAssetIds: Set<string>) {
  if ((asset.status === "ready_for_review" || asset.status === "in_review") && (assignedAssetIds.has(asset.id) || role === "reviewer" || role === "client")) return true;
  return asset.status === "changes_requested" && (role === "owner" || role === "creative");
}

function activityAction(type: ActivityEventType) {
  const actions: Record<ActivityEventType, string> = {
    project_created: "created Project",
    asset_created: "added Asset",
    asset_sent_for_review: "sent Asset for review",
    version_uploaded: "uploaded a new version of",
    annotation_created: "left feedback on",
    annotation_resolved: "resolved feedback on",
    changes_requested: "requested changes to",
    asset_approved: "approved",
  };
  return actions[type];
}

function activityHref(type: ActivityEventType, projectId: string | null, assetId: string | null) {
  if (type === "asset_sent_for_review") return "/reviews";
  if (type === "project_created" || type === "asset_created") return projectId ? `/projects/${projectId}` : "/projects";
  if (assetId) return `/assets/${assetId}`;
  return projectId ? `/projects/${projectId}` : "/";
}

function getStartOfCurrentWeek(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysFromMonday = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysFromMonday);
  return start;
}

function getCurrentWeekLabel() {
  return `Week of ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(getStartOfCurrentWeek())}`;
}
