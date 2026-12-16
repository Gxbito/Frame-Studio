import type { AssetStatus, ProjectMemberRole } from "@/types";

export function isAssetVisibleInReviewInbox(
  status: AssetStatus,
  projectRole: ProjectMemberRole | undefined,
  isAssignedReviewer: boolean,
) {
  if (status === "changes_requested") {
    return projectRole === "owner" || projectRole === "creative";
  }

  if (status === "ready_for_review" || status === "in_review") {
    return isAssignedReviewer || projectRole === "reviewer" || projectRole === "client";
  }

  return false;
}
