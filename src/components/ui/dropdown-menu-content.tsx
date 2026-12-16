import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export interface DropdownMenuContentProps extends ComponentProps<"div"> {
  align?: "start" | "end";
  side?: "bottom" | "right" | "top";
}

export function DropdownMenuContent({
  align = "start",
  className,
  side = "bottom",
  ...props
}: DropdownMenuContentProps) {
  return (
    <div
      className={cn(
        "absolute z-50 max-h-[min(70dvh,28rem)] overflow-y-auto overscroll-contain rounded-sm bg-surface-2 p-1 shadow-[var(--shadow-popover)] motion-safe:animate-[popover-enter_var(--duration-fast)_var(--ease-enter)_both]",
        side === "right"
          ? "left-full top-0 ml-1"
          : cn(side === "bottom" ? "top-full mt-1" : "bottom-full mb-1", align === "start" ? "left-0" : "right-0"),
        className,
      )}
      {...props}
    />
  );
}
