import { cn } from "@/lib/utils";

export interface OverviewProps {
  className?: string;
}

const metrics = [
  { label: "Active projects", valueClassName: "text-text-primary" },
  { label: "Ready for review", valueClassName: "text-status-info" },
  { label: "Changes requested", valueClassName: "text-status-danger" },
  { label: "Approved this week", valueClassName: "text-status-success" },
] as const;

export function Overview({ className }: OverviewProps) {
  return (
    <section
      aria-labelledby="overview-title"
      className={cn(
        "overflow-hidden rounded-sm border border-border-default bg-surface-1",
        className,
      )}
    >
      <header className="flex h-14 items-center border-b border-border-subtle px-5">
        <h2 id="overview-title" className="type-heading-3 text-text-primary">
          Overview
        </h2>
      </header>

      <dl>
        {metrics.map(({ label, valueClassName }) => (
          <div
            key={label}
            className="flex h-14 items-center justify-between gap-6 border-b border-border-subtle px-5 last:border-b-0"
          >
            <dt className="type-body-large text-text-secondary">{label}</dt>
            <dd className={cn("font-mono text-2xl leading-none font-medium", valueClassName)}>
              00
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
