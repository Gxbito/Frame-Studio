import type { ComponentProps } from "react";

import { StatusTag } from "@/components/shared";
import type { AssetStatus } from "@/types";
import { cn } from "@/lib/utils";

export interface AssetTabProps extends Omit<ComponentProps<"button">, "children" | "onClick"> {
  category: string | null;
  compact?: boolean;
  commentCount?: number;
  name: string;
  onSelect: () => void;
  selected?: boolean;
  status: AssetStatus;
  versionCount: number;
}

export function AssetTab({
  category,
  className,
  compact = false,
  commentCount = 0,
  name,
  onSelect,
  selected = false,
  status,
  versionCount,
  ...props
}: AssetTabProps) {
  const versionLabel = `${versionCount} ${versionCount === 1 ? "version" : "versions"}`;
  const itemCountLabel = commentCount > 0
    ? `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`
    : versionLabel;

  return (
    <button
      type="button"
      data-slot="asset-tab"
      data-selected={selected}
      data-status={status}
      aria-pressed={selected}
      aria-label={compact ? `${name}; ${itemCountLabel}; ${status.replaceAll("_", " ")}` : undefined}
      title={compact ? `${name} · ${itemCountLabel} · ${status.replaceAll("_", " ")}` : undefined}
      className={cn(
        "group/asset-tab flex w-full border-l-2 border-b border-transparent border-b-border-subtle text-left",
        compact ? "mx-auto size-9 max-w-9 items-center justify-center border-l-0 border-b-0 px-0 py-0" : "flex-col gap-0.5 rounded-r-sm px-2.5 py-2",
        "transition-[background-color,border-color,opacity] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
        "hover:bg-surface-1-hover focus-visible:outline-1 focus-visible:outline-border-focus",
        "data-[selected=true]:border-l-accent-default data-[selected=true]:bg-surface-1",
        compact && "data-[selected=true]:ring-1 data-[selected=true]:ring-accent-default",
        "data-[status=approved]:opacity-60 data-[status=approved]:hover:opacity-80",
        className,
      )}
      onClick={onSelect}
      {...props}
    >
      {compact ? (
        <span aria-hidden="true" className="type-label-medium grid size-7 place-items-center rounded-xs bg-surface-3 text-text-primary">{name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "A"}</span>
      ) : (
        <>
          <span className="type-label-medium block truncate text-text-primary">{name}</span>
          <span className="type-caption block truncate text-text-tertiary">
            {category ?? "Uncategorized"}
          </span>
          <span className="mt-1 flex min-w-0 items-center justify-between gap-2">
            <span className="type-metadata min-w-0 truncate text-text-tertiary">{itemCountLabel}</span>
            <StatusTag status={status} className="max-w-[58%] shrink-0 overflow-hidden text-ellipsis" />
          </span>
        </>
      )}
    </button>
  );
}
