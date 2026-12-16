"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";

import { EmptyState, FilterSortBar, type FilterSortOption } from "@/components/shared";
import { Button, Input } from "@/components/ui";
import { useProjectWorkspace } from "@/features/projects/project-workspace-provider";
import type { ProjectCardData, ProjectStatus } from "@/types";

import { ProjectCard } from "./project-card";

type ProjectFilter = "all" | ProjectStatus;
type ProjectSort = "updated" | "name" | "due-date";

const sortOptions = [
  { value: "updated", label: "Updated" },
  { value: "name", label: "Name" },
  { value: "due-date", label: "Due date" },
] as const;

export function ProjectsPage({ projects }: { projects: ProjectCardData[] }) {
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [sort, setSort] = useState<ProjectSort>("updated");
  const [query, setQuery] = useState("");
  const { openCreateProjectModal } = useProjectWorkspace();

  const visibleProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = projects.filter((project) => {
      const matchesStatus = filter === "all" || project.status === filter;
      const searchable = [project.name, project.description, project.category].filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery));
    });

    return filtered.sort((left, right) => {
      if (sort === "name") return left.name.localeCompare(right.name);
      if (sort === "due-date") {
        if (!left.dueDate && !right.dueDate) return left.name.localeCompare(right.name);
        if (!left.dueDate) return 1;
        if (!right.dueDate) return -1;
        return left.dueDate.localeCompare(right.dueDate);
      }
      return right.updatedAt.localeCompare(left.updatedAt);
    });
  }, [filter, projects, query, sort]);
  const filterOptions: FilterSortOption[] = [
    { id: "all", label: "All", count: projects.length },
    ...(["active", "completed", "archived"] as const).map((status) => ({
      id: status,
      label: status[0].toUpperCase() + status.slice(1),
      count: projects.filter((project) => project.status === status).length,
    })),
  ];

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-labelledby="projects-title">
      <header className="mx-0.5 mt-0.5 flex min-h-[58px] shrink-0 flex-wrap items-center justify-between gap-3 rounded-sm bg-background-subtle px-3 py-2 sm:px-4 lg:flex-nowrap">
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 id="projects-title" className="type-label-medium text-text-primary">Projects</h1>
          <span className="type-metadata text-text-tertiary">{projects.length} {projects.length === 1 ? "project" : "projects"}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
          <label className="relative min-w-[150px] flex-1 lg:max-w-[280px]">
            <Search aria-hidden="true" className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-tertiary" />
            <Input type="search" aria-label="Search projects" placeholder="Search projects..." inputSize="sm" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-8" />
          </label>
          <Button onClick={openCreateProjectModal}>New Project</Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-0.5">
        <div className="flex w-full flex-col">
          <FilterSortBar
            activeFilter={filter}
            filterAriaLabel="Filter projects by status"
            filters={filterOptions}
            onFilterChange={(value) => setFilter(value as ProjectFilter)}
            sort={{ ariaLabel: "Sort projects", onChange: (value) => setSort(value as ProjectSort), options: sortOptions, value: sort }}
          />

          {visibleProjects.length > 0 ? (
            <div className="mx-auto grid w-full grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-4 p-4">
              {visibleProjects.map((project, index) => <ProjectCard key={project.id} project={project} eagerPreview={index === 0} />)}
            </div>
          ) : projects.length === 0 ? (
            <div className="min-h-[272px] rounded-sm bg-surface-1">
              <EmptyState className="min-h-[272px]" icon={<ClipboardList />} title="No Projects Yet" description="Create a project to start building your workspace." action={<Button size="sm" onClick={openCreateProjectModal}>Create a Project</Button>} />
            </div>
          ) : (
            <div className="rounded-sm bg-surface-1 px-6 py-16 text-center">
              <h2 className="type-heading-3 text-text-primary">{query.trim() ? "No matching projects" : "No projects in this status"}</h2>
              <p className="type-body-medium mt-2 text-text-tertiary">{query.trim() ? "Try another name or clear your search." : "Choose another filter or create a new project."}</p>
              {query.trim() ? (
                <Button className="mt-4" size="sm" onClick={() => setQuery("")}>Clear search</Button>
              ) : (
                <Button className="mt-4" size="sm" onClick={openCreateProjectModal}>New Project</Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
