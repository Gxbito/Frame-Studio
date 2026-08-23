import { FolderKanban, LayoutDashboard, MessageSquareText } from "lucide-react";

import { NavigationTab, ProjectTab } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface NavbarProps {
  className?: string;
  projects?: readonly { id: string; name: string }[];
  userInitials?: string;
  userName?: string;
  userRole?: string;
}

const navigationItems = [
  { label: "Dashboard", icon: LayoutDashboard, selected: true },
  { label: "Projects", icon: FolderKanban, selected: false },
  { label: "Reviews", icon: MessageSquareText, selected: false },
] as const;

export function Navbar({
  className,
  projects = [],
  userInitials = "FT",
  userName = "Nombre de usuario",
  userRole = "Rol en proyecto",
}: NavbarProps) {
  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        "flex h-dvh w-[300px] shrink-0 flex-col border-r border-border-subtle bg-background-subtle",
        className,
      )}
    >
      <header className="flex h-[70px] shrink-0 items-center gap-3 border-b border-border-subtle px-4">
        <div
          aria-hidden="true"
          className="grid size-9 shrink-0 grid-cols-2 gap-0.5 bg-accent-default p-2.5"
        >
          <span className="bg-text-primary" />
          <span className="bg-text-primary/70" />
          <span className="bg-text-primary/70" />
          <span className="bg-text-primary" />
        </div>

        <div className="min-w-0">
          <p className="truncate text-[15px] leading-5 font-semibold text-text-primary">
            Frame Studio
          </p>
          <p className="truncate text-xs leading-4 text-text-tertiary">
            Creative Workspace
          </p>
        </div>
      </header>

      <nav className="min-h-0 flex-1 px-4 py-4">
        <p className="type-overline mb-3 px-0.5 text-text-tertiary">
          Navigation
        </p>

        <div className="flex flex-col gap-1">
          {navigationItems.map(({ icon: Icon, label, selected }) => (
            <NavigationTab key={label} icon={<Icon />} selected={selected}>
              {label}
            </NavigationTab>
          ))}
        </div>

        {projects.length > 0 ? (
          <div className="mt-8">
            <p className="type-overline px-0.5 text-text-tertiary">
              Recent Projects
            </p>
            <div className="mt-3 flex flex-col gap-1">
              {projects.map((project) => (
                <ProjectTab key={project.id}>{project.name}</ProjectTab>
              ))}
            </div>
          </div>
        ) : null}
      </nav>

      <footer className="flex h-16 shrink-0 items-center gap-2.5 border-t border-border-subtle px-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-default text-[11px] leading-none font-semibold text-text-primary">
          {userInitials}
        </div>

        <div className="min-w-0">
          <p className="truncate text-[13px] leading-4 font-semibold text-text-primary">
            {userName}
          </p>
          <p className="mt-0.5 truncate text-xs leading-4 text-text-tertiary">
            {userRole}
          </p>
        </div>
      </footer>
    </aside>
  );
}
