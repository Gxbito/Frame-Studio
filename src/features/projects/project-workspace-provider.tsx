"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { CreateProjectModal } from "./components/create-project-modal";
import type {
  CreateProjectFormValues,
  SessionProject,
} from "./types";

interface ProjectWorkspaceContextValue {
  projects: SessionProject[];
  openCreateProjectModal: () => void;
}

const ProjectWorkspaceContext =
  createContext<ProjectWorkspaceContextValue | null>(null);

export function ProjectWorkspaceProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<SessionProject[]>([]);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] =
    useState(false);

  const openCreateProjectModal = useCallback(() => {
    setIsCreateProjectModalOpen(true);
  }, []);

  const closeCreateProjectModal = useCallback(() => {
    setIsCreateProjectModalOpen(false);
  }, []);

  const createProject = useCallback((values: CreateProjectFormValues) => {
    setProjects((currentProjects) => [
      { id: crypto.randomUUID(), status: "active", ...values },
      ...currentProjects,
    ]);
  }, []);

  const contextValue = useMemo(
    () => ({ projects, openCreateProjectModal }),
    [openCreateProjectModal, projects],
  );

  return (
    <ProjectWorkspaceContext.Provider value={contextValue}>
      {children}
      {isCreateProjectModalOpen ? (
        <CreateProjectModal
          onClose={closeCreateProjectModal}
          onCreate={createProject}
        />
      ) : null}
    </ProjectWorkspaceContext.Provider>
  );
}

export function useProjectWorkspace() {
  const context = useContext(ProjectWorkspaceContext);

  if (!context) {
    throw new Error(
      "useProjectWorkspace must be used within ProjectWorkspaceProvider.",
    );
  }

  return context;
}
