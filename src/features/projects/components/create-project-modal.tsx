"use client";

import { X } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Button, Input, Select, Textarea, type SelectOption } from "@/components/ui";
import { createProjectAction, updateProjectAction, type ProjectFormState } from "@/features/projects/actions";
import { cn } from "@/lib/utils";
import type { ProjectCardData } from "@/types";
import type { ProjectMemberSummary, WorkspaceMemberOption } from "../types";
import { ProjectMembersField } from "./project-members-field";

const projectCategories: readonly SelectOption[] = [
  { label: "Campaign", value: "campaign" },
  { label: "Branding", value: "branding" },
  { label: "Social media", value: "social_media" },
  { label: "Web", value: "web" },
  { label: "Packaging", value: "packaging" },
  { label: "Photography", value: "photography" },
  { label: "Other", value: "other" },
];

export interface CreateProjectModalProps {
  className?: string;
  currentUserId: string;
  workspaceMembers: WorkspaceMemberOption[];
  members?: ProjectMemberSummary[];
  onClose?: () => void;
  project?: ProjectCardData;
}

export function CreateProjectModal({ className, currentUserId, workspaceMembers, members, onClose, project }: CreateProjectModalProps) {
  const [isOpen, setIsOpen] = useState(true);
  const action = project ? updateProjectAction.bind(null, project.id) : createProjectAction;
  const [state, formAction, isPending] = useActionState<ProjectFormState, FormData>(action, {});
  const dialogRef = useRef<HTMLDivElement>(null);

  function closeModal() {
    setIsOpen(false);
    onClose?.();
  }

  useEffect(() => {
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [isOpen]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background-canvas/80 p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-title"
        aria-describedby="project-form-description"
        className={cn("max-h-[calc(100dvh-3rem)] w-full max-w-[648px] overflow-y-auto rounded-md bg-surface-1 shadow-[var(--shadow-dialog)]", className)}
        onKeyDown={handleKeyDown}
      >
        <header className="flex items-start justify-between gap-6 border-b border-border-subtle px-6 py-6">
          <div>
            <h2 id="project-form-title" className="type-heading-3 text-text-primary">
              {project ? "Edit Project" : "Create Project"}
            </h2>
            <p id="project-form-description" className="type-body-large mt-1 text-text-secondary">
              {project ? "Update the project details." : "Create the project first. You can add assets and manage reviews afterward."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close project dialog"
            disabled={isPending}
            className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-xs text-text-secondary transition-colors hover:bg-surface-1-hover hover:text-text-primary disabled:opacity-50"
            onClick={closeModal}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <form action={formAction}>
          <div className="space-y-5 px-6 py-6">
            <Input
              data-autofocus
              label="Project name"
              placeholder="e.g. Meridian SS26"
              name="name"
              required
              inputSize="lg"
              defaultValue={project?.name ?? ""}
            />
            <Textarea
              label="Description"
              optional
              placeholder="Short description"
              name="description"
              className="min-h-[90px] resize-none"
              defaultValue={project?.description ?? ""}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Select
                label="Category"
                optional
                options={projectCategories}
                placeholder="Select Category"
                inputSize="lg"
                name="category"
                defaultValue={project?.category ?? ""}
              />
              <Input
                label="Due date"
                optional
                type="date"
                name="dueDate"
                inputSize="lg"
                defaultValue={project?.dueDate ?? ""}
              />
            </div>
            <ProjectMembersField
              currentUserId={currentUserId}
              creatorId={project?.createdBy ?? currentUserId}
              workspaceMembers={workspaceMembers}
              members={members ?? (project ? [] : workspaceMembers.filter((member) => member.id === currentUserId).map((member) => ({ userId: member.id, fullName: member.fullName, role: member.workspaceRole === "owner" ? "owner" as const : "creative" as const })))}
            />
            {state.error ? <p role="alert" className="text-sm text-status-danger">{state.error}</p> : null}
          </div>
          <footer className="flex justify-end gap-2 border-t border-border-subtle px-6 py-6">
            <button
              type="button"
              disabled={isPending}
              className="inline-flex h-9 items-center justify-center rounded-sm px-3 text-[13px] font-semibold text-text-primary hover:bg-surface-1-hover disabled:opacity-50"
              onClick={closeModal}
            >
              Cancel
            </button>
            <Button className="h-9" type="submit" disabled={isPending}>
              {isPending ? (project ? "Saving…" : "Creating…") : project ? "Save changes" : "Create Project"}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}

export function EditProjectDialog({ project, members, workspaceMembers, currentUserId, onClose }: { project: ProjectCardData; members: ProjectMemberSummary[]; workspaceMembers: WorkspaceMemberOption[]; currentUserId: string; onClose: () => void }) {
  return <CreateProjectModal project={project} members={members} workspaceMembers={workspaceMembers} currentUserId={currentUserId} onClose={onClose} />;
}
