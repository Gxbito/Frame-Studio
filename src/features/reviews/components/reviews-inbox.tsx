"use client";

import { ArrowUpRight, ClipboardList, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState, FilterSortBar, StatusTag, type FilterSortOption } from "@/components/shared";
import type { ReviewItem } from "../types";

const filters = [
  { id: "all", label: "All" },
  { id: "ready_for_review", label: "Ready" },
  { id: "in_review", label: "In Review" },
  { id: "changes_requested", label: "Changes" },
] as const;

type ReviewFilter = (typeof filters)[number]["id"];

export function ReviewsInbox({ items }: { items: ReviewItem[] }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const visibleItems = useMemo(
    () => items.filter((item) => filter === "all" || item.status === filter),
    [filter, items],
  );
  const filterOptions: FilterSortOption[] = filters.map(({ id, label }) => ({
    id,
    label,
    count: id === "all" ? items.length : items.filter((item) => item.status === id).length,
  }));

  return (
    <section aria-labelledby="reviews-title" className="flex min-h-0 flex-1 flex-col">
      <header className="mx-0.5 mt-0.5 flex min-h-[58px] shrink-0 items-center gap-2 rounded-sm bg-background-subtle px-3 sm:px-4">
        <h1 id="reviews-title" className="type-label-medium text-text-primary">Reviews</h1>
        <span className="type-metadata text-text-tertiary">{items.length} {items.length === 1 ? "asset" : "assets"}</span>
      </header>

      <FilterSortBar
        activeFilter={filter}
        className="mx-0.5 mt-0.5 w-[calc(100%-0.25rem)] shrink-0"
        filterAriaLabel="Filter reviews by status"
        filters={filterOptions}
        onFilterChange={(value) => setFilter(value as ReviewFilter)}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 lg:px-6">
        <div className="mx-auto w-full max-w-[1100px] pb-10">
          {visibleItems.length ? (
            <div className="overflow-x-auto rounded-sm bg-surface-1">
              <table className="w-full min-w-[760px] border-collapse text-left">
            <caption className="sr-only">Assets currently in the review workflow</caption>
            <thead className="h-10 border-b border-border-subtle bg-surface-2">
              <tr>
                <th scope="col" className="type-overline px-4 text-text-secondary">Asset / Project</th>
                <th scope="col" className="type-overline px-4 text-text-secondary">Version</th>
                <th scope="col" className="type-overline px-4 text-text-secondary">Status</th>
                <th scope="col" className="type-overline px-4 text-text-secondary">Feedback</th>
                <th scope="col" className="type-overline px-4 text-text-secondary">Updated</th>
                <th scope="col"><span className="sr-only">Open Reviewer</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {visibleItems.map((item, index) => (
                <tr key={item.id} className="group hover:bg-surface-1-hover">
                  <td className="px-4 py-3">
                    <Link href={`/assets/${item.id}`} className="flex min-w-0 items-center gap-3 rounded-xs focus-visible:outline-2 focus-visible:outline-border-focus">
                      <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden bg-background-canvas">
                        {item.thumbnailUrl ? <Image src={item.thumbnailUrl} alt="" fill unoptimized loading={index === 0 ? "eager" : "lazy"} sizes="48px" className="object-cover" /> : <ImageIcon aria-hidden="true" className="size-5 text-text-disabled" />}
                      </span>
                      <span className="min-w-0"><span className="block truncate type-label-small text-text-primary">{item.name}</span><span className="block truncate type-caption text-text-tertiary">{item.projectName}</span></span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-text-secondary">{item.versionNumber ? `v${item.versionNumber}` : "—"}</td>
                  <td className="px-4 py-3"><StatusTag status={item.status} /></td>
                  <td className="px-4 py-3 type-metadata text-text-tertiary">{item.openAnnotationsCount} open</td>
                  <td className="px-4 py-3 type-metadata text-text-tertiary">{formatUpdatedAt(item.updatedAt)}</td>
                  <td className="pr-3 text-right"><Link href={`/assets/${item.id}`} aria-label={`Open ${item.name} in Reviewer`} className="inline-grid size-8 place-items-center text-text-tertiary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"><ArrowUpRight className="size-4" /></Link></td>
                </tr>
              ))}
            </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<ClipboardList />} title={items.length ? "No reviews in this filter" : "No assets in review"} description={items.length ? "Choose another status to see review items." : "Assets sent for review will appear here."} />
          )}
        </div>
      </div>
    </section>
  );
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}
