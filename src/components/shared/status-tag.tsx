import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import type { StatusTagValue } from "@/types";

export interface StatusTagProps extends Omit<ComponentProps<"span">, "children"> {
  status: StatusTagValue;
}

const statusStyles: Record<StatusTagValue, string> = {
  active: "bg-accent-subtle text-accent-text",
  completed: "bg-status-surface-success text-status-success",
  archived: "bg-status-surface-neutral text-status-neutral",
  draft: "bg-status-surface-neutral text-status-neutral",
  ready_for_review: "bg-status-surface-info text-status-info",
  in_review: "bg-status-surface-warning text-status-warning",
  changes_requested: "bg-status-surface-danger text-status-danger",
  approved: "bg-status-surface-success text-status-success",
};

const statusLabels: Record<StatusTagValue, string> = {
  active: "ACTIVE",
  completed: "COMPLETED",
  archived: "ARCHIVED",
  draft: "DRAFT",
  ready_for_review: "READY FOR REVIEW",
  in_review: "IN REVIEW",
  changes_requested: "CHANGES REQUESTED",
  approved: "APPROVED",
};

export function StatusTag({ className, status, ...props }: StatusTagProps) {
  return (
    <span
      data-slot="status-tag"
      data-status={status}
      className={cn(
        "inline-flex h-[19px] w-fit items-center rounded-xs px-1",
        "font-mono text-[11px] leading-[13px] font-medium whitespace-nowrap",
        statusStyles[status],
        className,
      )}
      {...props}
    >
      {statusLabels[status]}
    </span>
  );
}
