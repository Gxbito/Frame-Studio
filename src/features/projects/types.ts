import type { AssetStatus, ProjectCardData, ProjectMemberRole } from "@/types";

export interface WorkspaceMemberOption {
  id: string;
  fullName: string;
  workspaceRole: "owner" | "member" | "client";
}

export interface ProjectMemberSummary {
  userId: string;
  fullName: string;
  role: ProjectMemberRole;
}

export interface ProjectAssetSummary {
  id: string;
  name: string;
  category: string | null;
  status: AssetStatus;
  currentVersionId: string | null;
  versionNumber: number | null;
  fileName: string | null;
  mimeType: string | null;
  fileSize: number | null;
  width: number | null;
  height: number | null;
  thumbnailUrl: string | null;
  versions: ProjectAssetVersionSummary[];
  openAnnotationsCount: number;
  updatedAt: string;
  reviewers: { id: string; fullName: string }[];
}

export interface ProjectAssetVersionSummary {
  id: string;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  thumbnailUrl: string | null;
  openAnnotationsCount: number;
}

export interface ProjectDetailData {
  project: ProjectCardData;
  assets: ProjectAssetSummary[];
  members: ProjectMemberSummary[];
  workspaceMembers: WorkspaceMemberOption[];
}
