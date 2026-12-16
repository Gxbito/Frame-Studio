import { Inbox } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared";
import { cn } from "@/lib/utils";
import type { DashboardActivityItem } from "../data";

export interface RecentActivityProps {
  className?: string;
  items: DashboardActivityItem[];
}

export function RecentActivity({ className, items }: RecentActivityProps) {
  return (
    <section
      aria-labelledby="recent-activity-title"
      className={cn("overflow-hidden rounded-sm bg-surface-1", className)}
    >
      <header className="flex h-14 items-center justify-between border-b border-border-subtle px-4 sm:px-5">
        <h2 id="recent-activity-title" className="type-heading-3 text-text-primary">
          Recent Activity
        </h2>
        <span className="type-metadata text-text-tertiary">{items.length}</span>
      </header>

      {items.length ? (
        <ul className="divide-y divide-border-subtle">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="flex gap-2.5 px-3 py-3 transition-colors hover:bg-surface-1-hover focus-visible:outline-2 focus-visible:outline-border-focus sm:px-4">
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-subtle text-[9px] font-semibold text-accent-text">{getInitials(item.actorName)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="truncate type-caption font-semibold text-text-primary">{item.actorName}</span>
                    <time dateTime={item.createdAt} className="shrink-0 type-metadata text-text-disabled">{formatActivityTime(item.createdAt)}</time>
                  </span>
                  <span className="mt-1 block type-caption leading-4 text-text-secondary">{item.action} <span className="font-medium text-text-primary">{item.targetName}</span></span>
                  <span className="mt-1 block truncate type-metadata text-text-tertiary">{item.projectName ?? "Workspace"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="min-h-[228px]">
          <EmptyState className="h-full min-h-[228px]" icon={<Inbox />} title="No activity yet" description="Project activity will appear here when your Workspace has events." />
        </div>
      )}
    </section>
  );
}

function getInitials(value: string) {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "FS";
}

function formatActivityTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}
