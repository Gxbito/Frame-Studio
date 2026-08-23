"use client";

import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/shared";
import { Button } from "@/components/ui";
import { ProjectCard } from "@/features/projects/components";
import { useProjectWorkspace } from "@/features/projects/project-workspace-provider";
import { cn } from "@/lib/utils";

import { NeedsYourAttention } from "./needs-your-attention";
import { Overview } from "./overview";
import { RecentActivity } from "./recent-activity";

export interface DashboardProps {
  className?: string;
}

export function Dashboard({ className }: DashboardProps) {
  const { openCreateProjectModal, projects } = useProjectWorkspace();

  return (
    <section className={cn("pb-10", className)} aria-labelledby="dashboard-title">
      <header className="mb-6 flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-2">
          <h1 id="dashboard-title" className="type-label-medium text-text-primary">
            Dashboard
          </h1>
          <span className="type-metadata truncate text-text-tertiary">
            Frame Studio · Aug 2026
          </span>
        </div>

        <Button size="sm" onClick={openCreateProjectModal}>
          New Project
        </Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <NeedsYourAttention />

        <div className="flex flex-col gap-6">
          <Overview />
          <RecentActivity />
        </div>
      </div>

      <section className="mt-6" aria-labelledby="active-projects-title">
        <h2 id="active-projects-title" className="type-heading-3 mb-4 text-text-primary">
          Active Projects
        </h2>

        {projects.length > 0 ? (
          <div className="grid gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                name={project.name}
                description={project.description}
                category={project.category}
                dueDate={project.dueDate}
                status={project.status}
                assetsCount={0}
                assetsInReviewCount={0}
                membersCount={1}
              />
            ))}
          </div>
        ) : (
          <div className="min-h-[272px] rounded-sm border border-border-default bg-surface-1">
            <EmptyState
              className="min-h-[272px]"
              icon={<ClipboardList />}
              title="No Projects Yet"
              description="Create a project to start building your workspace."
              action={
                <Button size="sm" onClick={openCreateProjectModal}>
                  Create a Project
                </Button>
              }
            />
          </div>
        )}
      </section>
    </section>
  );
}
