"use client";

import type { ReactNode } from "react";

import { useProjectWorkspace } from "@/features/projects/project-workspace-provider";

import { Navbar } from "./navbar";

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { projects } = useProjectWorkspace();

  return (
    <div className="flex h-dvh min-w-0 bg-background-base">
      <Navbar projects={projects} />

      <main className="flex h-dvh min-w-0 flex-1 justify-center overflow-y-auto py-10">
        <div className="min-h-full w-full max-w-[1100px]">{children}</div>
      </main>
    </div>
  );
}
