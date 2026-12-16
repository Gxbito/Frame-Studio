"use client";

import { ChevronDown, Image as ImageIcon, Send, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { StatusTag } from "@/components/shared";
import { DropdownMenuContent } from "@/components/ui";
import { UploadNewVersionModal } from "@/features/assets/components";
import type { AssetStatus } from "@/types";
import type { ProjectAssetVersionSummary, WorkspaceMemberOption } from "@/features/projects/types";

export interface AssetCardProps {
  assetId: string;
  name: string;
  category: string | null;
  status: AssetStatus;
  version: number | null;
  openAnnotationsCount: number;
  updatedAt: string;
  thumbnailUrl?: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  dimensions?: string | null;
  currentVersionId: string | null;
  reviewers: { id: string; fullName: string }[];
  workspaceMembers: WorkspaceMemberOption[];
  versions: ProjectAssetVersionSummary[];
  canUploadVersion: boolean;
  onAssetUpdated: () => void;
}

export function AssetCard({
  assetId,
  name,
  category,
  status,
  version,
  openAnnotationsCount,
  updatedAt,
  thumbnailUrl,
  fileName,
  mimeType,
  fileSize,
  dimensions,
  currentVersionId,
  reviewers,
  workspaceMembers,
  versions,
  canUploadVersion,
  onAssetUpdated,
}: AssetCardProps) {
  const [selectedVersionId, setSelectedVersionId] = useState(currentVersionId);
  const [isVersionMenuOpen, setIsVersionMenuOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReviewerPanelOpen, setIsReviewerPanelOpen] = useState(false);
  const [selectedReviewerIds, setSelectedReviewerIds] = useState<string[]>(reviewers.map((reviewer) => reviewer.id));
  const [isSavingReviewers, setIsSavingReviewers] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const versionMenuRef = useRef<HTMLDivElement>(null);
  const versionTriggerRef = useRef<HTMLButtonElement>(null);
  const selectedVersion = versions.find((item) => item.id === selectedVersionId) ?? versions[0];
  const previewUrl = selectedVersion ? selectedVersion.thumbnailUrl : thumbnailUrl;

  useEffect(() => {
    if (!isVersionMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!versionMenuRef.current?.contains(event.target as Node)) {
        setIsVersionMenuOpen(false);
        setIsReviewerPanelOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsVersionMenuOpen(false);
        setIsReviewerPanelOpen(false);
        versionTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVersionMenuOpen]);

  async function saveReviewers() {
    if (isSavingReviewers) return;
    setIsSavingReviewers(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/assets/${assetId}/reviewers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedReviewerIds }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudieron guardar los reviewers.");
      setIsReviewerPanelOpen(false);
      onAssetUpdated();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "No se pudieron guardar los reviewers.");
    } finally {
      setIsSavingReviewers(false);
    }
  }

  async function sendForReview() {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/assets/${assetId}/submit-for-review`, { method: "POST" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo enviar el Asset a revisión.");
      setIsVersionMenuOpen(false);
      onAssetUpdated();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "No se pudo enviar el Asset a revisión.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className={`group relative rounded-md bg-surface-1 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:-translate-y-px hover:shadow-[var(--shadow-popover)] ${isVersionMenuOpen ? "z-40" : ""}`}>
      <Link href={`/assets/${assetId}`} aria-label={`Open Reviewer for ${name}`} className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">
        <span className="sr-only">Open Reviewer for {name}</span>
      </Link>
      <div className="pointer-events-none relative aspect-[1.79] overflow-hidden rounded-t-md border-b border-border-subtle bg-background-canvas">
        {previewUrl ? (
          /* Signed Supabase URLs are short-lived and vary by deployment host. */
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <ImageIcon className="size-7 text-text-disabled" />
          </span>
        )}
        <div ref={versionMenuRef} className="pointer-events-none absolute left-3 top-3 z-20">
          <button
            ref={versionTriggerRef}
            type="button"
            aria-label={`Select Asset version, currently v${selectedVersion?.versionNumber ?? version ?? "none"}`}
            aria-controls={`asset-versions-${assetId}`}
            aria-expanded={isVersionMenuOpen}
            className="pointer-events-auto inline-flex items-center gap-1 bg-background-base/95 px-1.5 py-0.5 font-mono text-[11px] text-text-secondary outline-none hover:text-text-primary focus-visible:ring-1 focus-visible:ring-border-focus"
            onClick={() => { setActionError(null); setIsVersionMenuOpen((open) => !open); }}
            onKeyDown={(event) => { if (event.key === "Escape") setIsVersionMenuOpen(false); }}
          >
            {selectedVersion ? `v${selectedVersion.versionNumber}` : version ? `v${version}` : "No version"}
            <ChevronDown aria-hidden="true" className="size-3" />
          </button>
          {isVersionMenuOpen ? (
            <DropdownMenuContent id={`asset-versions-${assetId}`} role="group" aria-label="Asset versions and actions" className="pointer-events-auto w-56">
              <p className="px-2 py-1.5 type-overline text-text-tertiary">Versions</p>
              <div className="max-h-40 overflow-y-auto">
                {versions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selectedVersion?.id === item.id}
                    className="flex h-8 w-full items-center justify-between gap-3 px-2 text-left text-xs text-text-secondary hover:bg-surface-1-hover hover:text-text-primary aria-pressed:bg-surface-3 aria-pressed:text-text-primary"
                    onClick={() => { setSelectedVersionId(item.id); setIsVersionMenuOpen(false); }}
                  >
                    <span>v{item.versionNumber}{item.id === currentVersionId ? " · Current" : ""}</span>
                    <span className="type-metadata text-text-tertiary">{item.openAnnotationsCount} open</span>
                  </button>
                ))}
              </div>
              <div className="my-1 border-t border-border-default" />
              <button
                type="button"
                disabled={!canUploadVersion}
                className="flex h-8 w-full items-center gap-2 px-2 text-left text-xs text-text-primary hover:bg-surface-1-hover disabled:cursor-not-allowed disabled:text-text-disabled"
                onClick={() => { setIsVersionMenuOpen(false); setIsUploading(true); }}
              >
                <Upload aria-hidden="true" className="size-3.5" /> Upload New Version
              </button>
              <button
                type="button"
                disabled={!canUploadVersion}
                className="flex h-8 w-full items-center justify-between gap-2 px-2 text-left text-xs text-text-primary hover:bg-surface-1-hover disabled:cursor-not-allowed disabled:text-text-disabled"
                onClick={() => setIsReviewerPanelOpen((open) => !open)}
              >
                <span>Assign reviewers</span><span className="type-metadata text-text-tertiary">{selectedReviewerIds.length}</span>
              </button>
              {isReviewerPanelOpen ? (
                <div role="group" aria-label={`Reviewers for ${name}`} className="mt-1 border-t border-border-default pt-2">
                  <p className="px-2 pb-1 type-overline text-text-tertiary">Workspace members</p>
                  <div className="max-h-36 overflow-y-auto">
                    {workspaceMembers.map((member) => (
                      <label key={member.id} className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-xs text-text-secondary hover:bg-surface-1-hover">
                        <input type="checkbox" checked={selectedReviewerIds.includes(member.id)} onChange={(event) => setSelectedReviewerIds((previous) => event.target.checked ? [...previous, member.id] : previous.filter((id) => id !== member.id))} className="size-3.5 accent-accent-default" />
                        <span className="min-w-0 flex-1 truncate">{member.fullName}</span><span className="type-metadata capitalize text-text-tertiary">{member.workspaceRole}</span>
                      </label>
                    ))}
                    {workspaceMembers.length === 0 ? <p className="px-2 py-2 type-caption text-text-tertiary">No Workspace members available.</p> : null}
                  </div>
                  <button type="button" disabled={isSavingReviewers} onClick={() => void saveReviewers()} className="mt-2 h-8 w-full bg-accent-default px-2 text-xs font-semibold text-text-primary disabled:opacity-50">{isSavingReviewers ? "Saving…" : "Save reviewers"}</button>
                </div>
              ) : null}
              {status === "draft" ? (
                <button
                  type="button"
                  disabled={isSubmitting || !canUploadVersion}
                  className="flex h-8 w-full items-center gap-2 px-2 text-left text-xs text-text-primary hover:bg-surface-1-hover disabled:cursor-wait disabled:text-text-disabled"
                  onClick={sendForReview}
                >
                  <Send aria-hidden="true" className="size-3.5" /> {isSubmitting ? "Sending…" : "Send current version for review"}
                </button>
              ) : null}
              {actionError ? <p role="alert" className="px-2 py-2 text-xs text-status-danger">{actionError}</p> : null}
            </DropdownMenuContent>
          ) : null}
        </div>
      </div>
      <div className="pointer-events-none relative z-10 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="type-label-medium truncate text-text-primary">{name}</h3>
          <StatusTag status={status} />
        </div>
        <p className="type-caption mt-1 truncate text-text-tertiary">{category ?? "Uncategorized"}</p>
        {(selectedVersion?.fileName || fileName || selectedVersion?.mimeType || mimeType || selectedVersion?.fileSize || fileSize) ? (
          <p className="type-metadata mt-2 truncate text-text-disabled" title={[selectedVersion?.fileName ?? fileName, selectedVersion?.mimeType ?? mimeType, selectedVersion?.width && selectedVersion?.height ? `${selectedVersion.width} × ${selectedVersion.height}` : dimensions, selectedVersion?.fileSize ? formatFileSize(selectedVersion.fileSize) : fileSize ? formatFileSize(fileSize) : null].filter(Boolean).join(" · ")}>
            {[(selectedVersion?.mimeType ?? mimeType)?.replace("image/", "").toUpperCase(), selectedVersion?.width && selectedVersion?.height ? `${selectedVersion.width} × ${selectedVersion.height}` : dimensions, selectedVersion?.fileSize ? formatFileSize(selectedVersion.fileSize) : fileSize ? formatFileSize(fileSize) : null].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="type-caption text-text-secondary">
            {selectedVersion?.openAnnotationsCount ?? openAnnotationsCount} {(selectedVersion?.openAnnotationsCount ?? openAnnotationsCount) === 1 ? "open annotation" : "open annotations"}
          </p>
          <p className="type-metadata text-text-disabled">{formatUpdatedAt(updatedAt)}</p>
        </div>
      </div>
      {isUploading ? (
        <UploadNewVersionModal
          assetId={assetId}
          assetName={name}
          currentVersion={version ?? 0}
          onClose={() => setIsUploading(false)}
          onUploaded={onAssetUpdated}
        />
      ) : null}
    </article>
  );
}

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}
