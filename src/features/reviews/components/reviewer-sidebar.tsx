"use client";

import { useState } from "react";

import { AssetTab } from "@/features/assets/components";
import { SidebarCollapseButton } from "@/components/layout/sidebar-collapse-button";
import { cn } from "@/lib/utils";
import type { ReviewerData } from "../types";

export interface ReviewerSidebarProps {
  project: ReviewerData["project"];
  assets: ReviewerData["assets"];
  selectedAssetId: string;
  onSelectAsset: (assetId: string) => void;
  className?: string;
}

export function ReviewerSidebar({
  project,
  assets,
  selectedAssetId,
  onSelectAsset,
  className,
}: ReviewerSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label={`${project.name} assets navigation`}
      className={cn("hidden h-full min-h-0 shrink-0 flex-col mr-0.5 overflow-hidden bg-background-subtle rounded-md transition-[width] duration-[var(--duration-medium)] ease-[var(--ease-standard)] motion-reduce:transition-none lg:flex", collapsed ? "w-[52px]" : "w-[263px]", className)}
    >
      <header className={cn("group/sidebar-header flex h-8 shrink-0 items-center border-b border-border-subtle", collapsed ? "justify-center px-1" : "justify-between gap-2 px-3")}>
        {collapsed ? (
          <SidebarCollapseButton collapsed sidebarLabel="Reviewer sidebar" controls="reviewer-sidebar-content" onClick={() => setCollapsed(false)} />
        ) : (
          <>
            <h1 className="type-overline truncate uppercase text-text-tertiary">Project Assets</h1>
            <SidebarCollapseButton collapsed={false} sidebarLabel="Reviewer sidebar" controls="reviewer-sidebar-content" onClick={() => setCollapsed(true)} className="opacity-0 group-hover/sidebar-header:opacity-100 focus-visible:opacity-100" />
          </>
        )}
      </header>

      <nav id="reviewer-sidebar-content" aria-label="Project Assets" className={cn("min-h-0 flex-1 overflow-y-auto py-0", collapsed ? "px-1" : "px-0")}>
        <div className="flex flex-col">
          {assets.map((asset) => (
            <AssetTab
              key={asset.id}
              name={asset.name}
              category={asset.category}
              versionCount={asset.versionCount}
              commentCount={asset.commentCount}
              status={asset.status}
              compact={collapsed}
              selected={asset.id === selectedAssetId}
              onSelect={() => onSelectAsset(asset.id)}
            />
          ))}
        </div>
      </nav>

    </aside>
  );
}
