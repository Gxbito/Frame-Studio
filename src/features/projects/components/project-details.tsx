"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { FilterSortBar, StatusTag, type FilterSortOption } from "@/components/shared";
import { Button } from "@/components/ui";
import { AddAssetModal } from "@/features/assets/components";
import type { AssetStatus } from "@/types";
import type { ProjectDetailData } from "@/features/projects/types";

import { AssetCard } from "./asset-card";
import { EditProjectDialog } from "./create-project-modal";
import { ProjectActionsMenu } from "./project-actions-menu";

const filters: { id: "all" | AssetStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "in_review", label: "In Review" },
  { id: "changes_requested", label: "Changes Requested" },
  { id: "approved", label: "Approved" },
  { id: "ready_for_review", label: "Ready for Review" },
  { id: "draft", label: "Draft" },
];

const sortOptions = [
  { value: "updated", label: "Updated" },
  { value: "name", label: "Name" },
] as const;

const statusSegments: { status: AssetStatus; label: string; color: string }[] = [
  { status: "approved", label: "Approved", color: "bg-status-success" },
  { status: "in_review", label: "In review", color: "bg-status-warning" },
  { status: "changes_requested", label: "Changes requested", color: "bg-status-danger" },
  { status: "ready_for_review", label: "Ready for review", color: "bg-status-info" },
  { status: "draft", label: "Draft", color: "bg-status-neutral" },
];

export function ProjectDetails({ detail, currentUserId }: { detail: ProjectDetailData; currentUserId: string }) {
  const router = useRouter();
  const { project, assets } = detail;
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [sort, setSort] = useState("updated");
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingAsset, setIsAddingAsset] = useState(false);
  const visibleAssets = useMemo(() => assets
    .filter((asset) => filter === "all" || asset.status === filter)
    .sort((left, right) => sort === "name" ? left.name.localeCompare(right.name) : right.updatedAt.localeCompare(left.updatedAt)), [assets, filter, sort]);
  const approvedCount = project.assetCountsByStatus.approved;
  const approvedPercent = project.assetsCount ? Math.round((approvedCount / project.assetsCount) * 100) : 0;
  const filterOptions: FilterSortOption[] = filters.map(({ id, label }) => ({
    id,
    label,
    count: id === "all" ? project.assetsCount : project.assetCountsByStatus[id],
  }));

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-labelledby="project-title">
      <header className="mx-0.5 mt-0.5 flex min-h-[54px] shrink-0 items-center justify-between gap-3 rounded-sm bg-background-subtle px-3 sm:px-4">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 type-caption">
          <Link href="/projects" className="shrink-0 text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus">Projects</Link>
          <span aria-hidden="true" className="text-text-disabled">›</span>
          <span className="truncate text-text-primary">{project.name}</span>
        </nav>
        <span className="hidden shrink-0 type-metadata text-text-tertiary sm:block">Project Overview</span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pt-0.5 pb-4 lg:pb-5">
        <div className="mx-auto flex w-full flex-col">
          <section className="mx-0.5 flex flex-col gap-5 rounded-md bg-surface-1 p-3 sm:p-3.5 lg:flex-row lg:items-end lg:justify-between" aria-label="Project overview">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="type-overline text-text-tertiary">{project.category ? formatCategory(project.category) : "Project"}</span>
                <StatusTag status={project.status} />
              </div>
              <h1 id="project-title" className="type-heading-1 text-text-primary">{project.name}</h1>
              {project.description ? <p className="mt-1 type-body-small text-text-tertiary">{project.description}</p> : null}
            </div>

            <div className="flex min-w-0 flex-col gap-3 lg:w-[min(100%,620px)] lg:items-end">
              <div className="flex w-full flex-wrap items-center justify-start gap-3 lg:justify-end">
                <MemberStack members={detail.members} />
                {project.dueDate ? (
                  <>
                    <span aria-hidden="true" className="hidden h-4 border-l border-border-default sm:block" />
                    <span className="inline-flex items-center gap-1.5 type-metadata text-text-tertiary"><CalendarDays aria-hidden="true" className="size-3.5" />Due <span className="text-text-primary">{formatDueDate(project.dueDate)}</span></span>
                  </>
                ) : null}
                <span aria-hidden="true" className="hidden h-4 border-l border-border-default sm:block" />
                <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
                  <Button type="button" disabled={project.status !== "active"} title={project.status !== "active" ? "Only active Projects can add Assets" : undefined} onClick={() => setIsAddingAsset(true)}>Add Asset</Button>
                  <ProjectActionsMenu project={project} onEdit={() => setIsEditing(true)} />
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:max-w-[420px]">
                <p className="font-mono text-[11px] text-text-tertiary"><span className="text-status-success">{approvedPercent}% approved</span><span className="px-1.5 text-text-disabled">·</span>{approvedCount}/{project.assetsCount} assets</p>
                <div role="progressbar" aria-label="Project assets by status" aria-valuemin={0} aria-valuemax={100} aria-valuenow={approvedPercent} className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-3 sm:max-w-[224px]">
                  {statusSegments.map(({ status, label, color }) => {
                    const count = project.assetCountsByStatus[status];
                    if (!count || !project.assetsCount) return null;
                    return <span key={status} title={`${label}: ${count}`} aria-hidden="true" className={color} style={{ width: `${(count / project.assetsCount) * 100}%` }} />;
                  })}
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="project-assets-title" className="pt-0.5">
            <h2 id="project-assets-title" className="sr-only">Project Assets</h2>
            <FilterSortBar
              activeFilter={filter}
              className="mx-0.5 mb-3 w-[calc(100%-0.25rem)]"
              contentClassName="px-3 sm:px-4 lg:px-4"
              filterAriaLabel="Filter assets by status"
              filters={filterOptions}
              onFilterChange={(value) => setFilter(value as (typeof filters)[number]["id"])}
              sort={{ ariaLabel: "Sort assets", onChange: setSort, options: sortOptions, value: sort }}
            />

            {visibleAssets.length ? (
              <div className="px-3 sm:px-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {visibleAssets.map((asset) => (
                  <AssetCard
                    key={`${asset.id}:${asset.currentVersionId ?? "none"}:${asset.reviewers.map((reviewer) => reviewer.id).sort().join(",")}`}
                    assetId={asset.id}
                    name={asset.name}
                    category={asset.category}
                    status={asset.status}
                    version={asset.versionNumber}
                    thumbnailUrl={asset.thumbnailUrl ?? undefined}
                    fileName={asset.fileName}
                    mimeType={asset.mimeType}
                    fileSize={asset.fileSize}
                    dimensions={asset.width && asset.height ? `${asset.width} × ${asset.height}` : null}
                    openAnnotationsCount={asset.openAnnotationsCount}
                    updatedAt={asset.updatedAt}
                    currentVersionId={asset.currentVersionId}
                    reviewers={asset.reviewers}
                    workspaceMembers={detail.workspaceMembers}
                    versions={asset.versions}
                    canUploadVersion={project.status === "active"}
                    onAssetUpdated={() => router.refresh()}
                  />
                ))}
                </div>
              </div>
            ) : (
              <div className="px-3 sm:px-4">
                <div className="rounded-md bg-surface-1 px-6 py-14 text-center">
                  <h3 className="type-heading-3 text-text-primary">{assets.length ? "No assets in this status" : "No assets yet"}</h3>
                  <p className="type-body-medium mt-2 text-text-tertiary">{assets.length ? "Choose another filter to see this Project's assets." : "Assets added to this Project will appear here."}</p>
                  {!assets.length && project.status === "active" ? <Button className="mt-4" size="sm" onClick={() => setIsAddingAsset(true)}>Add Asset</Button> : null}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {isAddingAsset ? <AddAssetModal projectId={project.id} onClose={() => setIsAddingAsset(false)} onUploaded={() => router.refresh()} /> : null}
      {isEditing ? <EditProjectDialog project={project} members={detail.members} workspaceMembers={detail.workspaceMembers} currentUserId={currentUserId} onClose={() => setIsEditing(false)} /> : null}
    </section>
  );
}

function MemberStack({ members }: { members: ProjectDetailData["members"] }) {
  const avatarColors = ["bg-accent-subtle text-accent-text", "bg-status-surface-info text-status-info", "bg-status-surface-success text-status-success", "bg-status-surface-danger text-status-danger", "bg-surface-3 text-text-primary"];
  const visibleMembers = members.slice(0, 5);

  return (
    <div className="inline-flex items-center gap-2" aria-label={`${members.length} project ${members.length === 1 ? "member" : "members"}`}>
      <div className="flex -space-x-1.5" aria-hidden="true">
        {visibleMembers.map((member, index) => (
          <span key={member.userId} title={member.fullName} className={`grid size-6 place-items-center rounded-full border border-background-base font-mono text-[9px] font-medium ${avatarColors[index % avatarColors.length]}`}>
            {getInitials(member.fullName)}
          </span>
        ))}
      </div>
      <span className="font-mono text-[11px] text-text-tertiary">{members.length}</span>
    </div>
  );
}

function getInitials(fullName: string) {
  return fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "FS";
}

function formatCategory(value: string) {
  return value.replaceAll("_", " ").toUpperCase();
}

function formatDueDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
}
