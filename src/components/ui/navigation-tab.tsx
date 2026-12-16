import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface NavigationTabProps extends ComponentProps<"button"> {
  icon?: ReactNode;
  selected?: boolean;
}

export function NavigationTab({
  children,
  className,
  icon,
  selected = false,
  type = "button",
  ...props
}: NavigationTabProps) {
  return (
    <button
      type={type}
      data-slot="navigation-tab"
      data-selected={selected}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "inline-flex h-9 w-full items-center gap-[5px] rounded-xs border border-transparent px-2.5",
        "text-left text-[13px] leading-[13px] font-medium text-text-tertiary",
        "transition-[height,background-color,border-color,color,transform] duration-[var(--duration-normal)] ease-[var(--ease-standard)] active:translate-y-px",
        "hover:bg-surface-1-hover hover:text-text-secondary",
        "data-[selected=true]:h-[38px] data-[selected=true]:border-border-default data-[selected=true]:bg-surface-2 data-[selected=true]:text-text-primary",
        "data-[selected=true]:hover:bg-surface-2-hover data-[selected=true]:hover:text-text-primary",
        "disabled:pointer-events-none disabled:text-text-disabled",
        "[&_svg]:size-[18px] [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
