import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  action?: ReactNode;
  className?: string;
  description?: string;
  icon: ReactNode;
  title: string;
}

export function EmptyState({
  action,
  className,
  description,
  icon,
  title,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 text-center",
        className,
      )}
    >
      <div aria-hidden="true" className="mb-4 text-border-default [&_svg]:size-16">
        {icon}
      </div>
      <h3 className="type-label-medium text-text-primary">{title}</h3>
      {description ? (
        <p className="type-body-small mt-1 text-text-tertiary">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
