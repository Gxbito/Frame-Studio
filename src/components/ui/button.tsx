import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type ButtonSize = "default" | "sm";

export interface ButtonProps extends ComponentProps<"button"> {
  size?: ButtonSize;
}

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-[34px] px-3.5 text-[13px] leading-[13px] tracking-[0.01em]",
  sm: "h-7 px-2.5 text-xs leading-3",
};

export function Button({
  className,
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      data-slot="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xs bg-accent-default font-semibold text-text-primary select-none",
        "transition-[background-color,transform,box-shadow] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
        "hover:bg-accent-hover active:translate-y-px active:bg-accent-active",
        "disabled:pointer-events-none disabled:opacity-50",
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
