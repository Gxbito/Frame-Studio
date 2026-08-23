import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/shared";
import { cn } from "@/lib/utils";

export interface NeedsYourAttentionProps {
  className?: string;
}

export function NeedsYourAttention({ className }: NeedsYourAttentionProps) {
  return (
    <section
      aria-labelledby="needs-your-attention-title"
      className={cn(
        "overflow-hidden rounded-sm border border-border-default bg-surface-1",
        className,
      )}
    >
      <header className="flex h-14 items-center justify-between gap-6 border-b border-border-subtle px-5">
        <h2 id="needs-your-attention-title" className="type-heading-3 text-text-primary">
          Needs your attention
        </h2>

        <span aria-hidden="true" className="font-mono text-[13px] leading-4 text-text-secondary">
          View all reviews →
        </span>
      </header>

      <div>
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            No assets currently need your attention.
          </caption>
          <colgroup>
            <col className="w-[52%]" />
            <col className="w-[18%]" />
            <col className="w-[24%]" />
            <col className="w-[6%]" />
          </colgroup>
          <thead className="h-10 border-b border-border-subtle bg-surface-2">
            <tr>
              <th scope="col" className="type-overline px-5 text-text-secondary">
                Asset/project
              </th>
              <th scope="col" className="type-overline px-5 text-text-secondary">
                Version
              </th>
              <th scope="col" className="type-overline px-5 text-text-secondary">
                Status
              </th>
              <th scope="col">
                <span className="sr-only">Open review</span>
              </th>
            </tr>
          </thead>
          <tbody />
        </table>

        <EmptyState
          className="min-h-[438px]"
          icon={<ClipboardList />}
          title="No items need attention"
          description="Reviews requiring your attention will appear here."
        />
      </div>
    </section>
  );
}
