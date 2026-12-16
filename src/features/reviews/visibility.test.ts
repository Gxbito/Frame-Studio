import { describe, expect, it } from "vitest";

import { isAssetVisibleInReviewInbox } from "./visibility";

describe("isAssetVisibleInReviewInbox", () => {
  it("shows ready work to assigned reviewers and project reviewers", () => {
    expect(isAssetVisibleInReviewInbox("ready_for_review", undefined, true)).toBe(true);
    expect(isAssetVisibleInReviewInbox("in_review", "reviewer", false)).toBe(true);
    expect(isAssetVisibleInReviewInbox("ready_for_review", "client", false)).toBe(true);
  });

  it("hides review work from unassigned creatives", () => {
    expect(isAssetVisibleInReviewInbox("ready_for_review", "creative", false)).toBe(false);
    expect(isAssetVisibleInReviewInbox("in_review", "owner", false)).toBe(false);
  });

  it("shows requested changes to the creative team", () => {
    expect(isAssetVisibleInReviewInbox("changes_requested", "creative", false)).toBe(true);
    expect(isAssetVisibleInReviewInbox("changes_requested", "owner", false)).toBe(true);
  });

  it("hides requested changes from reviewers and hides draft or approved assets", () => {
    expect(isAssetVisibleInReviewInbox("changes_requested", "reviewer", true)).toBe(false);
    expect(isAssetVisibleInReviewInbox("draft", "creative", true)).toBe(false);
    expect(isAssetVisibleInReviewInbox("approved", "client", true)).toBe(false);
  });
});
