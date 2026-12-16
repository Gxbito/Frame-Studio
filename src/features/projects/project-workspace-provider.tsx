"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { CreateProjectModal } from "./components/create-project-modal";
import type { WorkspaceMemberOption } from "./types";

interface ProjectWorkspaceContextValue {
  openCreateProjectModal: () => void;
}

const ProjectWorkspaceContext =
  createContext<ProjectWorkspaceContextValue | null>(null);

export function ProjectWorkspaceProvider({ children, currentUserId, workspaceMembers }: { children: ReactNode; currentUserId: string; workspaceMembers: WorkspaceMemberOption[] }) {
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] =
    useState(false);

  const openCreateProjectModal = useCallback(() => {
    setIsCreateProjectModalOpen(true);
  }, []);

  const closeCreateProjectModal = useCallback(() => {
    setIsCreateProjectModalOpen(false);
  }, []);

  return (
    <ProjectWorkspaceContext.Provider value={{ openCreateProjectModal }}>
      {children}
      {isCreateProjectModalOpen ? (
        <CreateProjectModal
          onClose={closeCreateProjectModal}
          currentUserId={currentUserId}
          workspaceMembers={workspaceMembers}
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
