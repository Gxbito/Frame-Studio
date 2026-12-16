import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CreateProjectModal } from "./create-project-modal";

vi.mock("@/features/projects/actions", () => ({
  createProjectAction: vi.fn(),
  updateProjectAction: vi.fn(),
}));

describe("CreateProjectModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("announces the dialog, labels its fields, and moves focus into the form", async () => {
    render(<CreateProjectModal currentUserId="user-1" workspaceMembers={[]} members={[]} />);

    expect(screen.getByRole("dialog", { name: "Create Project" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Project name" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Project name" })).toHaveFocus());
  });

  it("keeps keyboard focus inside and closes with Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateProjectModal currentUserId="user-1" workspaceMembers={[]} members={[]} onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "Create Project" });
    const lastButton = screen.getByRole("button", { name: "Create Project" });
    const closeButton = screen.getByRole("button", { name: "Close project dialog" });

    lastButton.focus();
    await user.keyboard("{Tab}");
    expect(closeButton).toHaveFocus();
    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog).not.toBeInTheDocument();
  });
});
