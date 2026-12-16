"use client";

import { Select, type SelectOption } from "@/components/ui";
import { cn } from "@/lib/utils";

export type FilterSortOption = {
  id: string;
  label: string;
  count: number;
};

export interface FilterSortBarProps {
  activeFilter: string;
  contentClassName?: string;
  filterAriaLabel: string;
  filters: readonly FilterSortOption[];
  onFilterChange: (filter: string) => void;
  sort?: {
    ariaLabel: string;
    onChange: (value: string) => void;
    options: readonly SelectOption[];
    value: string;
  };
  className?: string;
}

export function FilterSortBar({
  activeFilter,
  className,
  contentClassName,
  filterAriaLabel,
  filters,
  onFilterChange,
  sort,
}: FilterSortBarProps) {
  return (
    <div className={cn("flex w-full flex-wrap items-center justify-between gap-3 rounded-md bg-background-subtle py-2.5", className)}>
      <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-1 px-4 sm:px-5 lg:px-6", contentClassName)}>
        <div className="flex min-w-0 flex-wrap items-center gap-1" role="group" aria-label={filterAriaLabel}>
          {filters.map(({ id, label, count }) => {
            const selected = activeFilter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onFilterChange(id)}
                className="flex h-8 shrink-0 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-text-tertiary transition-colors hover:bg-surface-1 hover:text-text-secondary aria-pressed:bg-surface-2 aria-pressed:text-text-primary aria-pressed:hover:bg-surface-2 aria-pressed:hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"
              >
                {label}
                <span className={selected ? "font-mono text-accent-text" : "font-mono text-text-disabled"}>{count}</span>
              </button>
            );
          })}
        </div>
        {sort ? (
          <div className="ml-auto flex shrink-0 items-center gap-2 pl-1">
            <span className="type-metadata text-text-tertiary">Sort by</span>
            <Select
              aria-label={sort.ariaLabel}
              inputSize="sm"
              value={sort.value}
              onValueChange={sort.onChange}
              options={sort.options}
              containerClassName="w-[132px] shrink-0"
              className="bg-surface-1"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
