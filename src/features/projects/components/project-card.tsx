import { StatusTag } from "@/components/shared";
import { cn } from "@/lib/utils";
import type { ProjectCategory, ProjectStatus } from "@/types";

export interface ProjectCardProps {
  className?: string;
  name?: string;
  description?: string | null;
  category?: ProjectCategory | null;
  dueDate?: string | null;
  status?: ProjectStatus;
  assetsCount?: number;
  assetsInReviewCount?: number;
  membersCount?: number;
}

const categoryLabels: Record<ProjectCategory, string> = {
  branding: "Branding",
  campaign: "Campaign",
  other: "Other",
  packaging: "Packaging",
  photography: "Photography",
  social_media: "Social media",
  web: "Web",
};

export function ProjectCard({
  assetsCount = 14,
  assetsInReviewCount = 3,
  category = "campaign",
  className,
  description = "Desc",
  dueDate,
  membersCount = 4,
  name = "Campaign Hero",
  status = "active",
}: ProjectCardProps) {
  const summary = [category ? categoryLabels[category] : null, description]
    .filter(Boolean)
    .join(" — ");

  return (
    <article
      aria-label={name}
      className={cn(
        "overflow-hidden rounded-sm border border-border-default bg-surface-1",
        className,
      )}
    >
      <div
        role="img"
        aria-label="Project preview placeholder"
        className="grid aspect-[16/5] min-h-48 grid-cols-3 overflow-hidden bg-background-canvas"
      >
        <div className="border-r border-border-subtle bg-background-canvas" />
        <div className="border-r border-border-subtle bg-surface-1" />
        <div className="bg-background-canvas" />
      </div>

      <div className="p-8">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h2 className="type-heading-1 truncate text-text-primary">
              {name}
            </h2>
            <p className="type-body-large mt-2 truncate text-text-secondary">
              {summary || "No description"}
            </p>
          </div>

          <StatusTag status={status} />
        </div>

        <div className="my-6 border-t border-border-subtle" />

        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
          <div className="flex gap-6">
            <div>
              <p className="type-overline text-text-tertiary">Assets</p>
              <p className="type-heading-2 mt-1 text-text-primary">{assetsCount}</p>
            </div>

            <div className="border-l border-border-subtle pl-6">
              <p className="type-overline text-text-tertiary">In review</p>
              <p className="type-heading-2 mt-1 text-text-primary">
                {assetsInReviewCount}
              </p>
            </div>
          </div>

          {dueDate ? (
            <p className="type-body-large text-text-secondary">Due {dueDate}</p>
          ) : null}
        </div>

        <div className="mt-8 flex items-center gap-4">
          <div aria-label={`${membersCount} project members`} className="flex items-center">
            {Array.from({ length: Math.min(membersCount, 3) }, (_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border-2 border-surface-1 text-[11px] leading-none font-semibold text-text-primary",
                  index > 0 && "-ml-2",
                  index === 0
                    ? "bg-accent-default"
                    : index === 1
                      ? "bg-status-info"
                      : "bg-status-success",
                )}
              >
                FT
              </span>
            ))}
          </div>

          <p className="type-body-medium text-text-secondary">
            {membersCount} {membersCount === 1 ? "member" : "members"}
          </p>
        </div>
      </div>
    </article>
  );
}
