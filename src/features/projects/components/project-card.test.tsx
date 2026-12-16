import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProjectCardData } from "@/types";
import { ProjectCard } from "./project-card";

function makeProject(previewUrl: string | null): ProjectCardData {
  return {
    id: "project-1",
    workspaceId: "workspace-1",
    name: "Casa Nómada — Colección Invierno",
    description: null,
    category: "campaign",
    status: "active",
    dueDate: null,
    createdBy: "user-1",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    assetsCount: previewUrl ? 1 : 0,
    assetsInReviewCount: 0,
    assetCountsByStatus: {
      draft: previewUrl ? 1 : 0,
      ready_for_review: 0,
      in_review: 0,
      changes_requested: 0,
      approved: 0,
    },
    membersCount: 1,
    previewUrl,
  };
}

describe("ProjectCard", () => {
  it("uses the signed preview URL from the project's current asset", () => {
    render(<ProjectCard project={makeProject("https://storage.example/current-asset.jpg?token=abc")} />);

    expect(screen.getByRole("img", { name: "Preview asset for Casa Nómada — Colección Invierno" })).toHaveAttribute(
      "src",
      "https://storage.example/current-asset.jpg?token=abc",
    );
  });

  it("shows an honest empty cover when the project has no asset preview", () => {
    render(<ProjectCard project={makeProject(null)} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open project Casa Nómada — Colección Invierno" })).toHaveAttribute(
      "href",
      "/projects/project-1",
    );
  });
});
