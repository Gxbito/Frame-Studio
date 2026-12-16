"use client";

import { ChevronDown, FolderKanban, Keyboard, LayoutDashboard, LogOut, MessageSquareText, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { DropdownMenuContent } from "@/components/ui";
import { signOutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";
import { SidebarCollapseButton } from "./sidebar-collapse-button";
import { UserFooter } from "./user-footer";

export interface AppNavbarProps {
  className?: string;
  userName: string;
  userRole: string;
}

const navigationItems = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Projects", icon: FolderKanban, href: "/projects" },
  { label: "Reviews", icon: MessageSquareText, href: "/reviews" },
] as const;

export function AppNavbar({
  className,
  userName,
  userRole,
}: AppNavbarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const shortcutsRef = useRef<HTMLDivElement>(null);
  const shortcutsTriggerRef = useRef<HTMLButtonElement>(null);
  const userInitials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "FS";

  useEffect(() => {
    if (!shortcutsOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!shortcutsRef.current?.contains(event.target as Node)) setShortcutsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShortcutsOpen(false);
        shortcutsTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [shortcutsOpen]);

  return (
    <>
      <div className="shrink-0 border-b border-border-subtle bg-background-subtle md:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <div aria-hidden="true" className="grid size-8 shrink-0 grid-cols-2 gap-0.5 bg-accent-default p-2">
            <span className="bg-text-primary" /><span className="bg-text-primary/70" />
            <span className="bg-text-primary/70" /><span className="bg-text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text-primary">Frame Studio</p>
            <p className="truncate text-[11px] text-text-tertiary">Creative Workspace</p>
          </div>
          <span title={userName} aria-label={`Signed in as ${userName}`} className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-default text-[10px] font-semibold text-text-primary">{userInitials}</span>
          <form action={signOutAction}>
            <button aria-label="Sign out" className="grid size-9 place-items-center rounded-xs text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus" title="Sign out" type="submit">
              <LogOut aria-hidden="true" className="size-4" />
            </button>
          </form>
        </div>
        <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-3 pb-2">
          {navigationItems.map(({ icon: Icon, label, href }) => {
            const selected = pathname === href;
            return (
              <Link key={label} href={href} aria-current={selected ? "page" : undefined} className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-xs border border-transparent px-3 text-xs font-medium text-text-tertiary hover:bg-surface-1-hover hover:text-text-secondary",
                selected && "border-border-default bg-surface-2 text-text-primary",
              )}>
                <Icon aria-hidden="true" className="size-4" />{label}
              </Link>
            );
          })}
        </nav>
      </div>

      <aside
        aria-label="Main navigation"
        className={cn(
          "relative m-0.5 mr-0 hidden h-[calc(100dvh-0.25rem)] shrink-0 flex-col rounded-md bg-background-subtle transition-[width] duration-[var(--duration-medium)] ease-[var(--ease-standard)] motion-reduce:transition-none md:flex",
          collapsed ? "w-[52px]" : "w-[300px]",
          className,
        )}
      >
      <header className={cn("flex shrink-0 border-b border-border-subtle", collapsed ? "h-[58px] items-center justify-center" : "h-[54px] items-center gap-3 px-3")}>
        {collapsed ? (
          <button type="button" aria-label="Expand navigation" title="Expand navigation" aria-controls="app-navigation-content" aria-expanded={false} onClick={() => setCollapsed(false)} className="grid size-[30px] shrink-0 place-items-center bg-accent-default focus-visible:outline-2 focus-visible:outline-border-focus">
            <BrandMark />
          </button>
        ) : (
          <>
            <div aria-hidden="true" className="size-[30px] shrink-0 bg-accent-default p-2">
              <BrandMark />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] leading-5 font-semibold text-text-primary">Frame Studio</p>
              <p className="truncate text-xs leading-4 text-text-tertiary">Creative Workspace</p>
            </div>
            <SidebarCollapseButton collapsed={false} sidebarLabel="navigation" controls="app-navigation-content" onClick={() => setCollapsed(true)} />
          </>
        )}
      </header>

      <nav id="app-navigation-content" aria-label="Main navigation links" className={cn("min-h-0 flex-1 overflow-y-auto py-3", collapsed ? "px-1.5" : "px-2.5")}>
        <div className="flex flex-col gap-1">
          {navigationItems.map(({ icon: Icon, label, href }) => {
            const selected = pathname === href || (href === "/reviews" && pathname.startsWith("/reviews/"));

            return (
              <Link
                key={label}
                href={href}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 w-full items-center rounded-sm border border-transparent transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-secondary motion-reduce:transition-none",
                  collapsed ? "justify-center px-0" : "gap-[5px] px-2.5",
                  "text-left text-[13px] leading-[13px] font-medium text-text-tertiary",
                  selected && "bg-surface-1 text-text-primary hover:bg-surface-1-hover hover:text-text-primary",
                  "[&_svg]:size-[18px] [&_svg]:shrink-0",
                )}
                aria-label={label}
                title={collapsed ? label : undefined}
              >
                <Icon aria-hidden="true" />
                {collapsed ? <span className="sr-only">{label}</span> : label}
              </Link>
            );
          })}
        </div>

      </nav>

      <div className={cn("relative shrink-0 border-t border-border-subtle", collapsed ? "space-y-1 px-1.5 py-2" : "space-y-1 px-2.5 py-2")}>
        <div ref={shortcutsRef} className="relative">
          <button
            ref={shortcutsTriggerRef}
            type="button"
            aria-label="Shortcuts"
            aria-controls="navigation-shortcuts"
            aria-expanded={shortcutsOpen}
            title={collapsed ? "Shortcuts" : undefined}
            onClick={() => setShortcutsOpen((open) => !open)}
            className={cn("flex h-9 w-full items-center rounded-sm text-left text-[13px] text-text-tertiary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus motion-reduce:transition-none", collapsed ? "justify-center" : "gap-2 px-2")}
          >
            <Keyboard aria-hidden="true" className="size-4 shrink-0" />
            {collapsed ? <span className="sr-only">Shortcuts</span> : <span className="min-w-0 flex-1">Shortcuts</span>}
            {!collapsed ? <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform", shortcutsOpen && "rotate-180")} /> : null}
          </button>
          {shortcutsOpen ? (
            <DropdownMenuContent id="navigation-shortcuts" role="region" aria-label="Shortcuts" side={collapsed ? "right" : "top"} className="w-56">
              <p className="px-2.5 py-2 text-xs leading-4 text-text-tertiary">Shortcuts will be available here.</p>
            </DropdownMenuContent>
          ) : null}
        </div>

        <button type="button" title={collapsed ? "Settings" : undefined} aria-label="Settings" className={cn("flex h-9 w-full items-center rounded-sm text-left text-[13px] text-text-tertiary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus", collapsed ? "justify-center" : "gap-2 px-2")}>
          <Settings aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed ? <span>Settings</span> : <span className="sr-only">Settings</span>}
        </button>
      </div>

      <UserFooter userName={userName} userRole={userRole} collapsed={collapsed} />
      </aside>
    </>
  );
}

function BrandMark() {
  return (
    <span aria-hidden="true" className="grid size-full grid-cols-2 gap-0.5">
      <span className="bg-text-primary" />
      <span className="bg-text-primary/70" />
      <span className="bg-text-primary/70" />
      <span className="bg-text-primary" />
    </span>
  );
}
