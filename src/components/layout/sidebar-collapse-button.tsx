"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export function SidebarCollapseButton({
  collapsed,
  sidebarLabel,
  controls,
  onClick,
  className,
}: {
  collapsed: boolean;
  sidebarLabel: string;
  controls: string;
  onClick: () => void;
  className?: string;
}) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const action = collapsed ? "Expand" : "Collapse";

  return (
    <button
      type="button"
      aria-label={`${action} ${sidebarLabel}`}
      aria-controls={controls}
      aria-expanded={!collapsed}
      title={`${action} ${sidebarLabel}`}
      onClick={onClick}
      className={cn("grid size-7 shrink-0 place-items-center rounded-xs text-text-tertiary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus motion-reduce:transition-none", className)}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
