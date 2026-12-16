import { describe, expect, it } from "vitest";

import { canMakeReviewDecision } from "./decision-rules";

describe("canMakeReviewDecision", () => {
  it.each(["ready_for_review", "in_review"] as const)("allows assigned reviewers to decide on %s current versions in active Projects", (assetStatus) => {
    expect(canMakeReviewDecision({ assetStatus, projectStatus: "active", isCurrentVersion: true, isAssignedReviewer: true })).toBe(true);
  });

  it.each(["draft", "changes_requested", "approved"] as const)("rejects %s Assets", (assetStatus) => {
    expect(canMakeReviewDecision({ assetStatus, projectStatus: "active", isCurrentVersion: true, isAssignedReviewer: true })).toBe(false);
  });

  it("rejects unassigned reviewers, historical versions, and closed Projects", () => {
    const base = { assetStatus: "in_review" as const, projectStatus: "active" as const, isCurrentVersion: true, isAssignedReviewer: true };
    expect(canMakeReviewDecision({ ...base, isAssignedReviewer: false })).toBe(false);
    expect(canMakeReviewDecision({ ...base, isCurrentVersion: false })).toBe(false);
    expect(canMakeReviewDecision({ ...base, projectStatus: "completed" })).toBe(false);
    expect(canMakeReviewDecision({ ...base, projectStatus: "archived" })).toBe(false);
  });
});
