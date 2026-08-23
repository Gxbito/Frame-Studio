export type ProjectStatus = "active" | "completed" | "archived";

export type ProjectCategory =
  | "campaign"
  | "branding"
  | "social_media"
  | "web"
  | "packaging"
  | "photography"
  | "other";

export type AssetStatus =
  | "draft"
  | "ready_for_review"
  | "in_review"
  | "changes_requested"
  | "approved";

export type StatusTagValue = ProjectStatus | AssetStatus;
