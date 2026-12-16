"use client";

import { FolderKanban, Keyboard, LayoutDashboard, LayoutGrid, MessageSquareText, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const avatarColors = ["bg-accent-subtle text-accent-text", "bg-status-surface-info text-status-info", "bg-status-surface-success text-status-success"];

export function ReviewerWorkspaceRail({ userName, userRole, projectId }: { userName: string; userRole: string; projectId: string }) {
  const pathname = usePathname();
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "FS";
  const navigation = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard, selected: pathname === "/" },
    { label: "Projects", href: "/projects", icon: FolderKanban, selected: pathname.startsWith("/projects") },
    { label: "Project assets", href: `/projects/${projectId}`, icon: LayoutGrid, selected: true },
    { label: "Reviews", href: "/reviews", icon: MessageSquareText, selected: false },
  ];

  return (
    <aside aria-label="Workspace navigation" className="my-0.5 hidden h-[calc(100dvh-4px)] w-12 shrink-0 flex-col items-center justify-between bg-background-canvas py-2 md:flex">
      <div className="flex flex-col items-center gap-2 mx-0.5">
        <Link href="/" aria-label="Frame Studio home" title="Frame Studio" className="grid size-8 place-items-center rounded-sm bg-surface-1 text-text-primary hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-border-focus">
          <span aria-hidden="true" className="grid size-4 grid-cols-2 gap-0.5">
            <span className="bg-accent-default" /><span className="bg-accent-default/70" />
            <span className="bg-accent-default/70" /><span className="bg-accent-default" />
          </span>
        </Link>
        <span aria-hidden="true" className="my-1 h-px w-5 bg-border-default" />
        <nav aria-label="Workspace sections" className="flex flex-col gap-1">
          {navigation.map(({ label, href, icon: Icon, selected }) => (
            <Link key={label} href={href} aria-label={label} aria-current={selected ? "page" : undefined} title={label} className={cn("grid size-8 place-items-center rounded-sm text-text-tertiary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus", selected && "bg-surface-3 text-text-primary")}>
              <Icon aria-hidden="true" className="size-[18px]" />
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-2">
        <button type="button" aria-label="Shortcuts" title="Shortcuts" className="grid size-8 place-items-center rounded-sm text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"><Keyboard aria-hidden="true" className="size-[18px]" /></button>
        <button type="button" aria-label="Settings" title="Settings" className="grid size-8 place-items-center rounded-sm text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"><Settings aria-hidden="true" className="size-[18px]" /></button>
        <span role="img" aria-label={`${userName}, ${userRole}`} title={userName} className={cn("grid size-7 place-items-center rounded-full font-mono text-[9px] font-semibold", avatarColors[0])}>{initials}</span>
      </div>
    </aside>
  );
}
