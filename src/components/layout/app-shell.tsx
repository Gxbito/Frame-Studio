"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

import { AppNavbar } from "./navbar";

export interface AppShellProps {
  children: ReactNode;
  userName: string;
  userRole: string;
}

export function AppShell({ children, userName, userRole }: AppShellProps) {
  const pathname = usePathname();
  const isDashboard = pathname === "/";
  const isProjectsPage = pathname === "/projects";
  const isProjectOverview = pathname.startsWith("/projects/");
  const isReviewsPage = pathname === "/reviews";
  const isFullBleedPage = isDashboard || isProjectsPage || isProjectOverview || isReviewsPage;
  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-background-base md:h-dvh md:flex-row md:overflow-hidden">
      <AppNavbar userName={userName} userRole={userRole} />

      <main className={cn("min-h-0 min-w-0 flex-1", isFullBleedPage ? "flex flex-col overflow-hidden" : "overflow-y-auto px-4 py-5 sm:px-6 md:px-6 md:py-8 xl:px-8")}>
        {isFullBleedPage ? children : <div className="mx-auto min-h-full w-full max-w-[1100px]">{children}</div>}
      </main>
    </div>
  );
}
