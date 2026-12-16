import { ArrowRight, FolderOpen, UsersRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { StatusTag } from "@/components/shared";
import { cn } from "@/lib/utils";
import type { ProjectCardData } from "@/types";

export interface ProjectCardProps {
  project: ProjectCardData;
  className?: string;
  eagerPreview?: boolean;
}

export function ProjectCard({ className, eagerPreview = false, project }: ProjectCardProps) {
  const summary = [project.description, project.category?.replaceAll("_", " ")]
    .filter(Boolean)
    .join(" - ");

  return (
    <Link
      href={`/projects/${project.id}`}
      aria-label={`Open project ${project.name}`}
      data-slot="project-card"
      className={cn(
        "group block overflow-hidden rounded-md bg-surface-1 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:-translate-y-px hover:shadow-[var(--shadow-popover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
        className,
      )}
    >
      <div className="relative grid h-[170px] place-items-center overflow-hidden border-b border-border-subtle bg-background-canvas sm:h-[190px]">
        {project.previewUrl ? (
          <Image
            src={project.previewUrl}
            alt={`Preview asset for ${project.name}`}
            fill
            unoptimized
            loading={eagerPreview ? "eager" : "lazy"}
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        ) : (
          <FolderOpen aria-hidden="true" className="size-8 text-text-disabled" />
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="type-label-medium truncate text-text-primary">{project.name}</h2>
            <p className="type-caption mt-1 truncate text-text-tertiary">{summary || "No description"}</p>
          </div>
          <StatusTag status={project.status} />
        </div>

        <div className="my-2.5 border-t border-border-subtle" />

        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-mono text-[11px] text-text-tertiary">
            <span>{project.assetsCount} {project.assetsCount === 1 ? "asset" : "assets"}</span>
            <span className="px-1.5 text-text-disabled" aria-hidden="true">·</span>
            <span className="text-accent-text">{project.assetsInReviewCount} in review</span>
          </p>
          {project.dueDate ? <p className="shrink-0 type-metadata text-text-tertiary">Due {formatDueDate(project.dueDate)}</p> : null}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3">
          <span className="inline-flex min-w-0 items-center gap-2 type-metadata text-text-secondary">
            {project.memberPreviews?.length ? (
              <span aria-hidden="true" className="flex -space-x-1.5">
                {project.memberPreviews.map((member, index) => (
                  <span
                    key={member.id}
                    title={member.fullName}
                    className={cn(
                      "grid size-5 place-items-center rounded-full border border-background-subtle text-[8px] font-semibold",
                      ["bg-accent-default text-text-primary", "bg-status-info text-background-base", "bg-status-success text-background-base"][index % 3],
                    )}
                  >
                    {member.initials}
                  </span>
                ))}
              </span>
            ) : <UsersRound aria-hidden="true" className="size-3.5 text-text-tertiary" />}
            {project.membersCount} {project.membersCount === 1 ? "member" : "members"}
          </span>
          <ArrowRight aria-hidden="true" className="size-4 text-text-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary" />
        </div>
      </div>
    </Link>
  );
}

function formatDueDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", timeZone: "UTC" })
    .format(new Date(`${value}T00:00:00.000Z`));
}
