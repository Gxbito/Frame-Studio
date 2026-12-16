export type ProjectStatus = "active" | "completed" | "archived";

export type ProjectCategory =
  | "campaign"
  | "branding"
  | "social_media"
  | "web"
  | "packaging"
  | "photography"
  | "other";

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  category: ProjectCategory | null;
  status: ProjectStatus;
  dueDate: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCardData extends Project {
  assetsCount: number;
  assetsInReviewCount: number;
  assetCountsByStatus: Record<AssetStatus, number>;
  membersCount: number;
  previewUrl: string | null;
  memberPreviews?: { id: string; fullName: string; initials: string }[];
}

export type AssetStatus =
  | "draft"
  | "ready_for_review"
  | "in_review"
  | "changes_requested"
  | "approved";

export type AnnotationStatus = "open" | "resolved";

export type ProjectMemberRole = "owner" | "creative" | "reviewer" | "client";

export type ActivityEventType =
  | "project_created"
  | "asset_created"
  | "asset_sent_for_review"
  | "version_uploaded"
  | "annotation_created"
  | "annotation_resolved"
  | "changes_requested"
  | "asset_approved";

export type StatusTagValue = ProjectStatus | AssetStatus;
