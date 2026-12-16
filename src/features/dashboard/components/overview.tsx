import { cn } from "@/lib/utils";

export interface OverviewProps {
  className?: string;
  values: {
    activeProjects: number;
    readyForReview: number;
    changesRequested: number;
    approvedThisWeek: number;
  };
}

const metricConfig = [
  { label: "Active projects", key: "activeProjects", valueClassName: "text-text-primary" },
  { label: "Ready for review", key: "readyForReview", valueClassName: "text-status-info" },
  { label: "Changes requested", key: "changesRequested", valueClassName: "text-status-danger" },
  { label: "Approved this week", key: "approvedThisWeek", valueClassName: "text-status-success" },
] as const;

export function Overview({ className, values }: OverviewProps) {
  return (
    <section
      aria-labelledby="overview-title"
      className={cn("grid grid-cols-2 gap-2 md:grid-cols-4", className)}
    >
      <h2 id="overview-title" className="sr-only">Overview</h2>
      <dl className="contents">
        {metricConfig.map(({ key, label, valueClassName }) => (
          <div
            key={label}
            className="min-w-0 rounded-sm bg-surface-1 px-4 py-3"
          >
            <dt className="type-overline truncate text-text-tertiary">{label}</dt>
            <dd className={cn("mt-2 font-mono text-2xl leading-none font-medium", valueClassName)}>
              {String(values[key]).padStart(2, "0")}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
