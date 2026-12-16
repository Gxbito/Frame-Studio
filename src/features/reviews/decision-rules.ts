import type { AssetStatus, ProjectStatus } from "@/types";

export function canMakeReviewDecision({
  assetStatus,
  projectStatus,
  isCurrentVersion,
  isAssignedReviewer,
}: {
  assetStatus: AssetStatus;
  projectStatus: ProjectStatus;
  isCurrentVersion: boolean;
  isAssignedReviewer: boolean;
}): boolean {
  return isAssignedReviewer
    && projectStatus === "active"
    && (assetStatus === "ready_for_review" || assetStatus === "in_review")
    && isCurrentVersion;
}
