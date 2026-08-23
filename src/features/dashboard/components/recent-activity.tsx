import { Inbox } from "lucide-react";

import { EmptyState } from "@/components/shared";
import { cn } from "@/lib/utils";

export interface RecentActivityProps {
  className?: string;
}

export function RecentActivity({ className }: RecentActivityProps) {
  return (
    <section
      aria-labelledby="recent-activity-title"
      aria-describedby="recent-activity-empty-state"
      className={cn(
        "overflow-hidden rounded-sm border border-border-default bg-surface-1",
        className,
      )}
    >
      <header className="flex h-14 items-center border-b border-border-subtle px-6">
        <h2 id="recent-activity-title" className="type-heading-3 text-text-primary">
          Recent Activity
        </h2>
      </header>

      <div className="min-h-[228px]">
        <EmptyState
          className="h-full min-h-[228px]"
          icon={<Inbox />}
          title="No activity yet"
          description="Project activity will appear here."
        />
        <p id="recent-activity-empty-state" className="sr-only">
          No recent activity is available.
        </p>
      </div>
    </section>
  );
}
