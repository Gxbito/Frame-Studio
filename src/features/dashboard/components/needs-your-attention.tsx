import { ArrowRight, ArrowUpRight, ClipboardList, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EmptyState, StatusTag } from "@/components/shared";
import { cn } from "@/lib/utils";
import type { AttentionAsset } from "../data";

export interface NeedsYourAttentionProps {
  assets: AttentionAsset[];
  className?: string;
}

export function NeedsYourAttention({ className, assets }: NeedsYourAttentionProps) {
  return (
    <section aria-labelledby="needs-your-attention-title" className={cn("overflow-hidden rounded-sm bg-surface-1", className)}>
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-border-subtle px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="needs-your-attention-title" className="type-heading-3 truncate text-text-primary">Needs your attention</h2>
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 type-metadata text-text-secondary">{assets.length}</span>
        </div>
        <Link href="/reviews" className="inline-flex shrink-0 items-center gap-1 type-caption text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus">View all reviews <ArrowRight aria-hidden="true" className="size-3.5" /></Link>
      </header>
      {assets.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] border-collapse text-left">
            <caption className="sr-only">Assets assigned to you that need review or have requested changes.</caption>
            <colgroup><col className="w-[57%]" /><col className="w-[14%]" /><col className="w-[23%]" /><col className="w-[6%]" /></colgroup>
            <thead className="h-9 border-b border-border-subtle bg-surface-2">
              <tr>
                <th scope="col" className="type-overline px-3 text-text-secondary sm:px-4">Asset / Project</th>
                <th scope="col" className="type-overline px-2 text-text-secondary">Version</th>
                <th scope="col" className="type-overline px-2 text-text-secondary">Status</th>
                <th scope="col"><span className="sr-only">Open review</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {assets.map((asset, index) => (
                <tr key={asset.id} className="group hover:bg-surface-1-hover">
                  <td className="px-3 py-2 sm:px-4">
                    <Link href={asset.href} className="flex min-w-0 items-center gap-3 rounded-xs focus-visible:outline-2 focus-visible:outline-border-focus">
                      <span className="relative grid h-11 w-[60px] shrink-0 place-items-center overflow-hidden bg-background-canvas">
                        {asset.thumbnailUrl ? <Image src={asset.thumbnailUrl} alt="" fill unoptimized loading={index === 0 ? "eager" : "lazy"} sizes="60px" className="object-cover" /> : <ImageIcon aria-hidden="true" className="size-5 text-text-disabled" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate type-label-small text-text-primary">{asset.name}</span>
                        <span className="block truncate type-caption text-text-tertiary">{asset.projectName}{asset.openAnnotationsCount > 0 ? ` · ${asset.openAnnotationsCount} open annotations` : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-2 py-2 font-mono text-xs text-text-secondary">{asset.versionNumber ? `v${asset.versionNumber}` : "—"}</td>
                  <td className="px-2 py-2"><StatusTag status={asset.status} /></td>
                  <td className="pr-2 text-right"><Link href={asset.href} aria-label={`Open ${asset.name}`} className="inline-grid size-7 place-items-center text-text-tertiary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus"><ArrowUpRight className="size-4" /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState className="min-h-[230px]" icon={<ClipboardList />} title="Nothing needs your attention" description="Assigned assets will appear here when review or requested changes need your attention." />
      )}
    </section>
  );
}
