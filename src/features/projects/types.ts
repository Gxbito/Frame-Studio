import type { ProjectCategory, ProjectStatus } from "@/types";

export interface CreateProjectFormValues {
  name: string;
  description: string | null;
  category: ProjectCategory | null;
  dueDate: string | null;
}

export interface RecentProjectNavigationItem {
  id: string;
  name: string;
}

export interface SessionProject extends CreateProjectFormValues {
  id: string;
  status: ProjectStatus;
}
