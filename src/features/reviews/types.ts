import type { AnnotationStatus, AssetStatus, ProjectStatus } from "@/types";

export interface ReviewerAssetTab {
  id: string;
  name: string;
  category: string | null;
  status: AssetStatus;
  versionCount: number;
  commentCount: number;
}

export interface ReviewerComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ReviewerAnnotation {
  id: string;
  versionId: string;
  x: number;
  y: number;
  status: AnnotationStatus;
  authorName: string;
  createdAt: string;
  comments: ReviewerComment[];
}

export interface ReviewerVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  versionNote: string | null;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  imageUrl: string;
}

export interface ReviewerDecision {
  id: string;
  decision: "approved" | "changes_requested";
  versionNumber: number | null;
  authorName: string;
  note: string | null;
  createdAt: string;
}

export interface ReviewerData {
  project: { id: string; name: string; description: string | null; status: ProjectStatus; dueDate: string | null };
  assets: ReviewerAssetTab[];
  asset: ReviewerAssetTab;
  currentVersionId: string | null;
  versions: ReviewerVersion[];
  annotations: ReviewerAnnotation[];
  decisions: ReviewerDecision[];
  memberCount: number;
  canReview: boolean;
  canManage: boolean;
}

export interface ReviewItem {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  status: Extract<AssetStatus, "ready_for_review" | "in_review" | "changes_requested">;
  versionNumber: number | null;
  thumbnailUrl: string | null;
  openAnnotationsCount: number;
  updatedAt: string;
}
