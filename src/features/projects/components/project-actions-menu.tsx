"use client";

import { MoreHorizontal } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";

import { transitionProjectStatusAction } from "@/features/projects/actions";
import { DropdownMenuContent } from "@/components/ui";
import type { ProjectCardData } from "@/types";

interface ProjectActionsMenuProps {
  project: ProjectCardData;
  onEdit: () => void;
}

export function ProjectActionsMenu({ project, onEdit }: ProjectActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, action, isPending] = useActionState(
    transitionProjectStatusAction.bind(null, project.id),
    {},
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    menuRef.current?.querySelector<HTMLButtonElement>("[role='menuitem']:not(:disabled)")?.focus();
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>("[role='menuitem']:not(:disabled)") ?? [],
    );
    const activeIndex = items.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }

    let nextIndex: number | undefined;
    if (event.key === "ArrowDown") nextIndex = (activeIndex + 1) % items.length;
    if (event.key === "ArrowUp") nextIndex = (activeIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;

    if (nextIndex !== undefined && items.length) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.value === "archived" && !window.confirm("Archive this Project? Its history will remain available.")) {
      event.preventDefault();
      return;
    }
    setIsOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <form action={action} onSubmit={handleSubmit}>
        <button
          ref={triggerRef}
          type="button"
          aria-label="Project actions"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls="project-actions-menu"
          disabled={isPending}
          onClick={() => setIsOpen((current) => !current)}
          className="inline-flex size-[34px] items-center justify-center rounded-xs text-text-secondary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus disabled:opacity-50"
        >
          <MoreHorizontal aria-hidden="true" size={16} />
        </button>

        {isOpen ? (
          <DropdownMenuContent
            ref={menuRef}
            id="project-actions-menu"
            role="menu"
            aria-label="Project actions"
            align="end"
            onKeyDown={handleMenuKeyDown}
            className="w-48"
          >
            <MenuItem onClick={() => { setIsOpen(false); onEdit(); }}>
              Edit Project
            </MenuItem>
            <MenuItem type="submit" name="targetStatus" value="completed" disabled={project.status !== "active" || isPending}>
              Complete Project
            </MenuItem>
            <MenuItem type="submit" name="targetStatus" value="archived" disabled={project.status === "archived" || isPending}>
              Archive Project
            </MenuItem>
          </DropdownMenuContent>
        ) : null}
      </form>
      {state.error ? <p role="alert" className="absolute right-0 top-full z-20 mt-2 w-56 rounded-sm bg-status-surface-danger p-2 text-xs text-status-danger">{state.error}</p> : null}
    </div>
  );
}

function MenuItem({
  children,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type="button"
      role="menuitem"
      className="flex h-9 w-full items-center rounded-xs px-2.5 text-left text-[13px] text-text-secondary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:bg-surface-1-hover focus-visible:text-text-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent"
      {...props}
    >
      {children}
    </button>
  );
}
