"use client";

import { LogOut } from "lucide-react";

import { cn } from "@/lib/utils";

import { signOutAction } from "@/features/auth/actions";

export function UserFooter({ userName, userRole, collapsed = false }: { userName: string; userRole: string; collapsed?: boolean }) {
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "FS";

  return (
    <footer className={cn("flex shrink-0 border-t border-border-subtle", collapsed ? "flex-col items-center gap-2 px-2 py-3" : "h-16 items-center gap-2.5 px-4")}>
      <div role={collapsed ? "img" : undefined} title={collapsed ? userName : undefined} aria-label={collapsed ? `${userName}, ${userRole}` : undefined} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-default text-[11px] leading-none font-semibold text-text-primary">
        {initials}
      </div>
      <div className={cn("min-w-0 flex-1", collapsed && "sr-only")}>
        <p className="truncate text-[13px] leading-4 font-semibold text-text-primary">{userName}</p>
        <p className="mt-0.5 truncate text-xs leading-4 text-text-tertiary">{userRole}</p>
      </div>
      <form action={signOutAction}>
        <button
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-xs text-text-tertiary transition-colors hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"
          type="submit"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </form>
    </footer>
  );
}
