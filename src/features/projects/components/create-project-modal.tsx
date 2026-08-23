"use client";

import { X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { Button, Input, Select, Textarea, type SelectOption } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ProjectCategory } from "@/types";

import type { CreateProjectFormValues } from "../types";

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
  onClose?: () => void;
  onCreate?: (values: CreateProjectFormValues) => void;
}

export function CreateProjectModal({
  className,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ProjectCategory | "">("");
  const [dueDate, setDueDate] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  function closeModal() {
    setIsOpen(false);
    onClose?.();
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [isOpen]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled])',
    );

    if (!focusableElements || focusableElements.length === 0) {
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = projectName.trim();
    if (!name) {
      return;
    }

    onCreate?.({
      name,
      description: description.trim() || null,
      category: category || null,
      dueDate: dueDate.trim() || null,
    });
    closeModal();
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background-canvas/80 p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        aria-describedby="create-project-description"
        className={cn(
          "w-full max-w-[648px] overflow-hidden rounded-md border border-border-default bg-surface-1",
          className,
        )}
        onKeyDown={handleKeyDown}
      >
        <header className="flex items-start justify-between gap-6 border-b border-border-subtle px-6 py-6">
          <div>
            <h2 id="create-project-title" className="type-heading-3 text-text-primary">
              Create Project
            </h2>
            <p id="create-project-description" className="type-body-large mt-1 text-text-secondary">
              Create the project first. You can add assets and manage reviews afterward.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close create project dialog"
            className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-xs text-text-secondary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-primary"
            onClick={closeModal}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
        <div className="space-y-5 px-6 py-6">
          <Input
            data-autofocus
            label="Project name"
            placeholder="Placeholder"
            required
            inputSize="lg"
            value={projectName}
            onChange={(event) => setProjectName(event.target.value)}
          />

          <Textarea
            label="Description"
            optional
            placeholder="Short description"
            className="min-h-[90px] resize-none"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Category"
              optional
              options={projectCategories}
              placeholder="Select Category"
              inputSize="lg"
              value={category}
              onValueChange={(value) => setCategory(value as ProjectCategory)}
            />
            <Input
              label="Due date"
              optional
              placeholder="dd/mm/aaaa"
              inputSize="lg"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </div>

          <Input
            label="Members"
            optional
            placeholder="Search members"
            inputSize="lg"
          />
        </div>

        <footer className="flex justify-end gap-2 border-t border-border-subtle px-6 py-6">
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-border-default px-3 text-[13px] leading-4 font-semibold text-text-primary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover"
            onClick={closeModal}
          >
            Cancel
          </button>
          <Button className="h-9" type="submit" disabled={!projectName.trim()}>
            Approve
          </Button>
        </footer>
        </form>
      </div>
    </div>
  );
}
