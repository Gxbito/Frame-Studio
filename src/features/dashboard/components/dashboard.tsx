"use client";

import { ArrowRight, ClipboardList, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared";
import { Button, Input } from "@/components/ui";
import { ProjectCard } from "@/features/projects/components";
import { useProjectWorkspace } from "@/features/projects/project-workspace-provider";
import { cn } from "@/lib/utils";
import type { ProjectCardData } from "@/types";
import type { AttentionAsset, DashboardActivityItem, DashboardOverviewData } from "../data";

import { NeedsYourAttention } from "./needs-your-attention";
import { Overview } from "./overview";
import { RecentActivity } from "./recent-activity";

export interface DashboardProps {
  activeProjects: ProjectCardData[];
  overview: DashboardOverviewData;
  periodLabel: string;
  attentionAssets: AttentionAsset[];
  recentActivity: DashboardActivityItem[];
  className?: string;
}

export function Dashboard({ className, activeProjects, overview, periodLabel, attentionAssets, recentActivity }: DashboardProps) {
  const { openCreateProjectModal } = useProjectWorkspace();
  const [query, setQuery] = useState("");
  const visibleProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return activeProjects.slice(0, 3);
    return activeProjects.filter((project) => [project.name, project.description, project.category].filter(Boolean).join(" ").toLocaleLowerCase().includes(normalizedQuery));
  }, [activeProjects, query]);

  return (
    <section className={cn("flex min-h-0 flex-1 flex-col", className)} aria-labelledby="dashboard-title">
      <header className="mx-0.5 mt-0.5 flex min-h-[54px] shrink-0 flex-wrap items-center gap-3 rounded-sm bg-background-subtle px-3 py-2 sm:px-4 lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h1 id="dashboard-title" className="type-label-medium shrink-0 text-text-primary">Dashboard</h1>
          <span className="hidden truncate type-metadata text-text-tertiary sm:inline">Frame Studio · {periodLabel}</span>
        </div>
        <label className="relative min-w-[160px] flex-1 lg:max-w-[280px]">
          <Search aria-hidden="true" className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-tertiary" />
          <Input aria-label="Search projects" placeholder="Search projects" inputSize="sm" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-8" />
        </label>
        <div className="hidden h-7 border-l border-border-default lg:block" aria-hidden="true" />
        <Button size="default" onClick={openCreateProjectModal}>New Project</Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 lg:px-6 lg:py-5">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5">
          <Overview values={overview} />

          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,2.1fr)_minmax(280px,1fr)]">
            <NeedsYourAttention assets={attentionAssets} />
            <RecentActivity items={recentActivity} />
          </div>

          <section aria-labelledby="active-projects-title" className="pb-5">
            <header className="mb-3 flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-3">
                <h2 id="active-projects-title" className="type-heading-3 text-text-primary">Active Projects</h2>
                <span className="type-metadata text-text-tertiary">{visibleProjects.length}</span>
              </div>
              <Link href="/projects" className="inline-flex items-center gap-1 type-caption text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus">View all projects <ArrowRight aria-hidden="true" className="size-3.5" /></Link>
            </header>

            {visibleProjects.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visibleProjects.map((project, index) => <ProjectCard key={project.id} project={project} eagerPreview={index === 0} />)}
              </div>
            ) : activeProjects.length > 0 ? (
              <div className="rounded-sm bg-surface-1 px-4 py-8 text-center type-body-small text-text-tertiary">No projects match “{query}”.</div>
            ) : (
              <div className="min-h-[220px] rounded-sm bg-surface-1">
                <EmptyState className="min-h-[220px]" icon={<ClipboardList />} title="No Projects Yet" description="Create a project to start building your workspace." action={<Button size="sm" onClick={openCreateProjectModal}>Create a Project</Button>} />
              </div>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
