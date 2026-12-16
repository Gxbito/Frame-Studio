import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export interface ProjectTabProps extends ComponentProps<"button"> {
  selected?: boolean;
}

export function ProjectTab({
  children,
  className,
  selected = false,
  type = "button",
  ...props
}: ProjectTabProps) {
  return (
    <button
      type={type}
      data-slot="project-tab"
      data-selected={selected}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "inline-flex h-9 w-full min-w-0 items-center gap-[5px] rounded-xs border border-transparent px-2.5",
        "text-left text-[13px] leading-[13px] font-medium text-text-tertiary",
        "transition-[height,gap,background-color,color,transform] duration-[var(--duration-normal)] ease-[var(--ease-standard)] active:translate-y-px",
        "hover:bg-surface-1-hover hover:text-text-secondary",
        "data-[selected=true]:h-[33px] data-[selected=true]:gap-2 data-[selected=true]:bg-transparent data-[selected=true]:text-text-primary",
        "data-[selected=true]:hover:bg-transparent data-[selected=true]:hover:text-text-primary",
        "disabled:pointer-events-none disabled:text-text-disabled",
        className,
      )}
      {...props}
    >
      <span
        data-slot="project-tab-indicator"
        aria-hidden="true"
        className={cn(
          "size-2 shrink-0 rounded-full bg-current",
          selected && "bg-accent-default",
        )}
      />
      <span className="truncate">{children}</span>
    </button>
  );
}
