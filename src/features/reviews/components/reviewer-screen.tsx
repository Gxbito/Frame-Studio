"use client";

import { CircleAlert, Expand, Filter, LogOut, Maximize, MessageSquare, Minus, MousePointer2, Plus, Send } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { StatusTag } from "@/components/shared";
import { DropdownMenuContent, Select } from "@/components/ui";
import { signOutAction } from "@/features/auth/actions";
import { FeedbackComment } from "@/features/annotations/components";
import { normalizeImagePoint } from "@/features/annotations/coordinates";
import type { ReviewerData } from "../types";
import { cn } from "@/lib/utils";
import { canMakeReviewDecision } from "../decision-rules";
import { ReviewerSidebar } from "./reviewer-sidebar";
import { ReviewerWorkspaceRail } from "./reviewer-workspace-rail";

export function ReviewerScreen({ data, userName, userRole }: { data: ReviewerData; userName: string; userRole: string }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const decisionDialogRef = useRef<HTMLDialogElement>(null);
  const annotationFilterRef = useRef<HTMLDivElement>(null);
  const annotationFilterTriggerRef = useRef<HTMLButtonElement>(null);
  const [versionId, setVersionId] = useState(data.currentVersionId ?? data.versions[0]?.id ?? "");
  const [tool, setTool] = useState<"select" | "comment">("select");
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftPoint, setDraftPoint] = useState<{ x: number; y: number } | null>(null);
  const [keyboardPoint, setKeyboardPoint] = useState<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [annotationBusyId, setAnnotationBusyId] = useState<string | null>(null);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<"approved" | "changes_requested" | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [annotationFilter, setAnnotationFilter] = useState<"all" | "open" | "resolved">("all");
  const [annotationFilterOpen, setAnnotationFilterOpen] = useState(false);
  const version = data.versions.find((item) => item.id === versionId);
  const annotations = useMemo(() => data.annotations.filter((item) => item.versionId === versionId), [data.annotations, versionId]);
  const selectedAnnotation = annotations.find((item) => item.id === selectedId);
  const isCurrentVersion = versionId === data.currentVersionId;
  const isFeedbackAvailable = data.project.status === "active" && (data.asset.status === "ready_for_review" || data.asset.status === "in_review") && isCurrentVersion;
  const canAnnotate = isFeedbackAvailable && (data.canReview || data.canManage);
  const canDecide = canMakeReviewDecision({ assetStatus: data.asset.status, projectStatus: data.project.status, isCurrentVersion, isAssignedReviewer: data.canReview });

  useEffect(() => {
    const dialog = decisionDialogRef.current;
    if (!dialog) return;
    if (pendingDecision && !dialog.open) dialog.showModal();
    if (!pendingDecision && dialog.open) dialog.close();
  }, [pendingDecision]);

  useEffect(() => {
    if (!annotationFilterOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!annotationFilterRef.current?.contains(event.target as Node)) setAnnotationFilterOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAnnotationFilterOpen(false);
        annotationFilterTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [annotationFilterOpen]);

  function placePin(event: React.MouseEvent<HTMLDivElement>) {
    if (tool !== "comment" || !canAnnotate || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const point = normalizeImagePoint(event.clientX, event.clientY, rect);
    if (!point) return;
    setKeyboardPoint(null);
    setDraftPoint(point);
    setSelectedId(null); setDraft(""); setError(null);
  }

  function handleImageKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (tool !== "comment" || !canAnnotate) return;
    const current = keyboardPoint ?? { x: 0.5, y: 0.5 };
    const step = event.shiftKey ? 0.1 : 0.025;
    const nextPoint = {
      x: Math.max(0, Math.min(1, current.x + (event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0))),
      y: Math.max(0, Math.min(1, current.y + (event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0))),
    };

    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      setKeyboardPoint(nextPoint);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setKeyboardPoint(null);
      setDraftPoint(current);
      setSelectedId(null);
      setDraft("");
      setError(null);
    }
  }

  async function submit() {
    if (!draft.trim() || busy) return;
    setBusy(true); setError(null);
    try {
      const isNew = Boolean(draftPoint);
      const response = await fetch(isNew ? `/api/assets/${data.asset.id}/annotations` : `/api/annotations/${selectedId}/comments`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isNew ? { versionId, x: draftPoint?.x, y: draftPoint?.y, body: draft } : { body: draft }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el comentario.");
      setDraft(""); setDraftPoint(null); setSelectedId(null); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el comentario."); }
    finally { setBusy(false); }
  }

  async function toggleStatus(annotationId: string, status: "open" | "resolved") {
    if (annotationBusyId) return;
    setError(null);
    setAnnotationBusyId(annotationId);
    try {
      const response = await fetch(`/api/annotations/${annotationId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar la anotación.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar la anotación.");
    } finally {
      setAnnotationBusyId(null);
    }
  }
  async function submitDecision() {
    if (!pendingDecision || !versionId || decisionBusy || !canDecide) return;
    setDecisionBusy(true);
    setDecisionError(null);
    try {
      const response = await fetch(`/api/assets/${data.asset.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId, decision: pendingDecision }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar la decisiÃ³n.");
      setPendingDecision(null);
      router.refresh();
    } catch (cause) {
      setDecisionError(cause instanceof Error ? cause.message : "No se pudo guardar la decisiÃ³n.");
    } finally {
      setDecisionBusy(false);
    }
  }

  const openCount = annotations.filter((item) => item.status === "open").length;
  const totalCount = annotations.length;
  const openAnnotations = annotations.filter((item) => item.status === "open");
  const resolvedAnnotations = annotations.filter((item) => item.status === "resolved");
  const visibleOpenAnnotations = annotationFilter === "resolved" ? [] : openAnnotations;
  const visibleResolvedAnnotations = annotationFilter === "open" ? [] : resolvedAnnotations;
  const renderAnnotation = (item: (typeof annotations)[number]) => {
    const index = annotations.findIndex((annotation) => annotation.id === item.id);
    const first = item.comments[0];
    return (
      <FeedbackComment
        key={item.id}
        annotationNumber={index + 1}
        authorName={first?.authorName ?? item.authorName}
        body={first?.body ?? "Annotation"}
        timestamp={formatCommentTime(first?.createdAt ?? item.createdAt)}
        status={item.status}
        selected={selectedId === item.id}
        canToggleStatus={canAnnotate && annotationBusyId !== item.id}
        onSelect={() => { setSelectedId(item.id); setDraftPoint(null); }}
        onToggleStatus={() => { void toggleStatus(item.id, item.status === "open" ? "resolved" : "open"); }}
        replies={item.comments.slice(1).map((comment) => ({ id: comment.id, authorName: comment.authorName, body: comment.body, timestamp: formatCommentTime(comment.createdAt) }))}
      />
    );
  };;
  return (
    <div className="flex min-h-dvh flex-col bg-background-base text-text-primary md:h-dvh md:min-h-[560px] md:flex-row md:overflow-hidden">
      <ReviewerWorkspaceRail userName={userName} userRole={userRole} projectId={data.project.id} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="mx-0.5 mt-0.5 flex min-h-12 shrink-0 flex-wrap items-center gap-2 rounded-md bg-background-subtle px-2.5 py-1.5 sm:px-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
            <Link href={`/projects/${data.project.id}`} className="truncate text-text-tertiary hover:text-text-primary">{data.project.name}</Link>
            <span className="hidden text-text-disabled lg:inline">â€º</span><span className="hidden truncate text-text-secondary lg:inline">{data.asset.name}</span>
            <StatusTag status={data.asset.status} className="hidden sm:inline-flex" />
          </div>
          <Select
            aria-label="Select asset"
            containerClassName="w-44 max-w-full lg:hidden"
            inputSize="sm"
            className="border-border-default bg-background-subtle text-xs"
            options={data.assets.map((asset) => ({ value: asset.id, label: asset.name }))}
            value={data.asset.id}
            onValueChange={(id) => router.push(`/assets/${id}`)}
          />
          <Select
            aria-label="Select version"
            containerClassName="w-[76px] shrink-0"
            inputSize="sm"
            className="border-border-default bg-background-subtle font-mono text-xs"
            options={data.versions.map((item) => ({ value: item.id, label: `v${item.versionNumber}` }))}
            value={versionId}
            onValueChange={(id) => { setVersionId(id); setSelectedId(null); setDraftPoint(null); }}
          />
          <form action={signOutAction} className="lg:hidden">
            <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-sm text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus">
              <LogOut aria-hidden="true" className="size-4" />
            </button>
          </form>
          <div className="flex items-center gap-1.5 border-l border-border-default pl-2 sm:gap-2 sm:pl-3">
            <button type="button" disabled={!canDecide || decisionBusy} title={!data.canReview ? "Only assigned reviewers can make a decision" : versionId !== data.currentVersionId ? "Decisions are disabled for historical versions" : undefined} onClick={() => { setDecisionError(null); setPendingDecision("changes_requested"); }} className="h-8 px-2.5 text-[11px] text-text-secondary hover:bg-surface-1-hover disabled:cursor-not-allowed disabled:text-text-disabled sm:px-3 sm:text-xs">Request changes</button>
            <button type="button" disabled={!canDecide || decisionBusy} title={!data.canReview ? "Only assigned reviewers can make a decision" : versionId !== data.currentVersionId ? "Decisions are disabled for historical versions" : undefined} onClick={() => { setDecisionError(null); setPendingDecision("approved"); }} className="h-8 rounded-xs bg-accent-default px-2.5 text-[11px] font-semibold text-text-primary hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 sm:text-xs">Approve</button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row m-0.5">
          <ReviewerSidebar project={data.project} assets={data.assets} selectedAssetId={data.asset.id} onSelectAsset={(id) => router.push(`/assets/${id}`)} />
          <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <section aria-label="Asset review canvas" className="flex min-h-[48dvh] min-w-0 flex-1 flex-col md:min-h-0">
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-background-base" style={{ backgroundImage: "radial-gradient(var(--canvas-grid) 0.7px, transparent 0.7px)", backgroundSize: "8px 8px" }} ref={stageRef}>
              <div className="absolute left-3 top-3 z-10 flex rounded-sm bg-surface-1 p-0.5">
                <button type="button" aria-label="Select tool" aria-pressed={tool === "select"} className={cn("grid size-7 place-items-center rounded-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]", tool === "select" ? "bg-surface-3 text-text-primary" : "text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary")} onClick={() => setTool("select")}><MousePointer2 className="size-3.5" /></button>
                <button type="button" aria-label="Comment tool" aria-pressed={tool === "comment"} disabled={!canAnnotate} title={!canAnnotate ? "Send this asset for review before adding feedback" : undefined} className={cn("grid size-7 place-items-center rounded-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] disabled:opacity-40", tool === "comment" ? "bg-surface-3 text-text-primary" : "text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary")} onClick={() => setTool("comment")}><MessageSquare className="size-3.5" /></button>
              </div>
              <div className="absolute right-3 top-3 z-10 flex h-8 items-center rounded-sm bg-surface-1 px-1 text-xs">
                <button aria-label="Zoom out" className="grid size-6 place-items-center text-text-tertiary hover:text-text-primary" onClick={() => setZoom((value) => Math.max(.25, value - .1))}><Minus className="size-3" /></button>
                <span className="min-w-12 text-center font-mono">{Math.round(zoom * 100)}%</span>
                <button aria-label="Zoom in" className="grid size-6 place-items-center text-text-tertiary hover:text-text-primary" onClick={() => setZoom((value) => Math.min(2, value + .1))}><Plus className="size-3" /></button>
                <span className="mx-1 h-5 border-l border-border-default" />
                <button aria-label="Fit image" className="grid size-6 place-items-center text-text-tertiary hover:text-text-primary" onClick={() => setZoom(1)}><Maximize className="size-3" /></button>
                <button aria-label="Toggle fullscreen" className="grid size-6 place-items-center text-text-tertiary hover:text-text-primary" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void stageRef.current?.requestFullscreen(); }}><Expand className="size-3" /></button>
              </div>
              {version?.imageUrl ? (
                <div ref={imageRef} role={tool === "comment" && canAnnotate ? "group" : undefined} tabIndex={tool === "comment" && canAnnotate ? 0 : -1} aria-label={tool === "comment" && canAnnotate ? "Place feedback on image. Use arrow keys to position the marker, then press Enter or Space." : undefined} aria-describedby={tool === "comment" && canAnnotate ? "review-image-keyboard-help" : undefined} onClick={placePin} onKeyDown={handleImageKeyDown} className={cn("relative max-h-[calc(100%-5rem)] max-w-[calc(100%-8.5rem)] shrink-0 shadow-[0_24px_48px_rgba(0,0,0,0.42)]", tool === "comment" && canAnnotate ? "cursor-crosshair focus-visible:outline-2 focus-visible:outline-border-focus" : "cursor-default")} style={{ width: version.width && version.height ? `min(calc((100dvh - 13rem) * ${version.width / version.height}), calc(100% - 8.5rem))` : "min(80%, 1000px)", aspectRatio: version.width && version.height ? `${version.width}/${version.height}` : "4/3", transform: `scale(${zoom})` }}>
                  <Image src={version.imageUrl} alt={version.fileName} width={version.width ?? 1600} height={version.height ?? 1200} unoptimized loading="eager" className="size-full select-none object-contain" draggable={false} />
                  {annotations.map((item, index) => <button key={item.id} type="button" aria-label={`Annotation ${index + 1}`} aria-pressed={item.id === selectedId} onClick={(event) => { event.stopPropagation(); setSelectedId(item.id); setDraftPoint(null); setTool("select"); }} className={cn("absolute z-10 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-text-primary text-[10px] font-mono text-text-primary shadow transition-[box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-standard)]", item.status === "resolved" ? "bg-text-disabled/80" : "bg-accent-default", selectedId === item.id && "ring-2 ring-text-primary")} style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}>{index + 1}</button>)}
                  {keyboardPoint ? <span aria-hidden="true" className="pointer-events-none absolute z-20 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-text-primary bg-accent-default text-xs text-text-primary shadow" style={{ left: `${keyboardPoint.x * 100}%`, top: `${keyboardPoint.y * 100}%` }}>+</span> : null}
                  {draftPoint ? <span aria-label="New annotation location" className="pointer-events-none absolute z-10 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-text-primary bg-accent-default text-[10px] text-text-primary" style={{ left: `${draftPoint.x * 100}%`, top: `${draftPoint.y * 100}%` }}>+</span> : null}
                  {tool === "comment" && canAnnotate ? <span id="review-image-keyboard-help" className="sr-only">Arrow keys move the marker by 2.5 percent. Hold Shift to move it by 10 percent. Enter or Space places it.</span> : null}
                </div>
              ) : <div className="max-w-sm px-6 text-center"><p className="type-label-medium text-text-primary">No version available</p><p className="type-caption mt-2 text-text-tertiary">Upload a file version before opening the Reviewer.</p></div>}
            </div>
            <footer className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-2 rounded-md bg-background-subtle px-3 py-1.5 font-mono text-[10px] text-text-tertiary mt-0.5">
              <span>{version ? [version.fileName, version.width && version.height ? `${version.width} Ã— ${version.height} px` : null, version.mimeType.split("/").pop()?.toUpperCase(), formatSize(version.fileSize)].filter(Boolean).join(" Â· ") : "No file"} <span className="mx-1 text-text-disabled">Â·</span><strong className="font-normal text-accent-text">{openCount}/{totalCount} annotations open</strong></span>
              {version?.versionNote ? <span className="min-w-0 flex-1 truncate text-text-secondary" title={version.versionNote}>Note: {version.versionNote}</span> : null}
              <span className="shrink-0">{data.memberCount} members</span>
            </footer>
          </section>

          <aside aria-label="Feedback" className="flex max-h-[45dvh] min-h-[220px] w-full shrink-0 flex-col rounded-md bg-background-subtle md:max-h-none md:min-h-0 md:w-[300px] xl:w-[328px] overflow-hidden ml-0.5">
            <header className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border-subtle px-2.5">
              <h2 className="type-metadata text-text-secondary">All annotations</h2>
              <div ref={annotationFilterRef} className="relative">
                <button
                  ref={annotationFilterTriggerRef}
                  type="button"
                  aria-label="Filter annotations"
                  aria-controls="annotation-filter-options"
                  aria-expanded={annotationFilterOpen}
                  title="Filter annotations"
                  className={cn("grid size-7 place-items-center rounded-xs text-text-tertiary hover:bg-surface-1-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focus", annotationFilter !== "all" && "text-accent-text")}
                  onClick={() => setAnnotationFilterOpen((open) => !open)}
                >
                  <Filter aria-hidden="true" className="size-3.5" />
                </button>
                {annotationFilterOpen ? (
                  <DropdownMenuContent id="annotation-filter-options" role="group" aria-label="Filter annotations" align="end" className="w-44">
                    {([
                      { value: "all", label: "All annotations", count: totalCount },
                      { value: "open", label: "Open", count: openCount },
                      { value: "resolved", label: "Resolved", count: resolvedAnnotations.length },
                    ] as const).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={annotationFilter === option.value}
                        className="flex h-8 w-full items-center justify-between gap-3 rounded-xs px-2 text-left text-xs text-text-secondary hover:bg-surface-1-hover hover:text-text-primary aria-pressed:bg-surface-3 aria-pressed:text-text-primary"
                        onClick={() => {
                          setAnnotationFilter(option.value);
                          if (option.value !== "all" && selectedAnnotation?.status !== option.value) setSelectedId(null);
                          setAnnotationFilterOpen(false);
                          annotationFilterTriggerRef.current?.focus();
                        }}
                      >
                        <span>{option.label}</span>
                        <span className="type-metadata text-text-tertiary">{option.count}</span>
                      </button>
                    ))}
                  </DropdownMenuContent>
                ) : null}
              </div>
            </header>
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2 py-2">
              {visibleOpenAnnotations.map(renderAnnotation)}
              {annotations.length === 0 && annotationFilter === "all" ? <p className="px-2 py-6 type-caption text-text-tertiary">No feedback on this version yet.</p> : null}
              {annotationFilter === "open" && openAnnotations.length === 0 ? <p className="px-2 py-6 type-caption text-text-tertiary">No open annotations.</p> : null}
              {annotationFilter === "resolved" && resolvedAnnotations.length === 0 ? <p className="px-2 py-6 type-caption text-text-tertiary">No resolved annotations.</p> : null}
              {visibleResolvedAnnotations.length ? (
                <section aria-label="Resolved annotations" className="mt-2 border-t border-border-subtle pt-2">
                  <h3 className="mb-1.5 type-metadata text-text-tertiary">Resolved ({resolvedAnnotations.length})</h3>
                  <div className="space-y-1.5">{visibleResolvedAnnotations.map(renderAnnotation)}</div>
                </section>
              ) : null}
              <details className="mx-2 my-3 border-t border-border-subtle pt-2">
                <summary className="cursor-pointer py-2 type-label-small text-text-secondary focus-visible:outline-2 focus-visible:outline-border-focus">
                  Decision history <span className="ml-1 type-metadata text-text-tertiary">{data.decisions.length}</span>
                </summary>
                {data.decisions.length ? (
                  <ol aria-label="Review decisions" className="divide-y divide-border-subtle">
                    {data.decisions.map((decision) => (
                      <li key={decision.id} className="py-2.5">
                        <p className={cn("type-label-small", decision.decision === "approved" ? "text-status-success" : "text-status-danger")}>
                          {decision.decision === "approved" ? "Approved" : "Changes requested"}
                          {decision.versionNumber ? ` Â· v${decision.versionNumber}` : ""}
                        </p>
                        <p className="mt-1 type-caption text-text-secondary">{decision.authorName}</p>
                        <time dateTime={decision.createdAt} className="type-metadata text-text-tertiary">{formatTime(decision.createdAt)}</time>
                        {decision.note ? <p className="mt-1 type-caption text-text-secondary">{decision.note}</p> : null}
                      </li>
                    ))}
                  </ol>
                ) : <p className="pb-2 type-caption text-text-tertiary">No review decisions yet.</p>}
              </details>
            </div>
            <form className="shrink-0 border-t border-border-subtle bg-background-subtle p-2.5" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
              <p className="mb-1.5 flex items-center gap-1.5 type-metadata text-text-tertiary">
                <CircleAlert aria-hidden="true" className="size-3 shrink-0" />
                {!isFeedbackAvailable ? "Send this Asset for review to add feedback." : !canAnnotate ? "You don't have permission to add feedback to this Asset." : draftPoint ? "Click placed. Add your feedback." : selectedAnnotation ? "Reply to this annotation" : tool === "comment" ? "Click on the image to place an annotation" : "Select Comment, then click on the image"}
              </p>
              <div className="flex min-h-9 items-center gap-1 rounded-sm border border-border-subtle bg-background-base pl-1.5 pr-1 focus-within:border-border-focus">
                <span role="img" aria-label={userName + " avatar"} className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-[9px] text-text-tertiary">
                  {userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "FS"}
                </span>
                <textarea
                  aria-label={draftPoint ? "New feedback" : "Reply"}
                  disabled={(!draftPoint && !selectedAnnotation) || !canAnnotate}
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={draftPoint ? "Write feedback…" : selectedAnnotation ? "Write a reply…" : "Click on the image"}
                  className="min-h-7 min-w-0 flex-1 resize-y border-0 bg-transparent px-1 py-1 text-[11px] text-text-primary placeholder:text-text-disabled focus-visible:outline-none disabled:cursor-default disabled:opacity-70"
                />
                <button type="submit" aria-label="Send feedback" disabled={busy || !draft.trim() || (!draftPoint && !selectedAnnotation)} className="grid size-7 shrink-0 place-items-center rounded-xs bg-accent-default text-text-primary hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40">
                  <Send className="size-3.5" />
                </button>
              </div>
              {error ? <p role="alert" className="mt-2 type-caption text-status-danger">{error}</p> : null}
            </form>
          </aside>
          </div>
          </main>
        </div>
      </div>
      {pendingDecision ? (
        <dialog ref={decisionDialogRef} aria-labelledby="review-decision-title" aria-describedby="review-decision-description" onCancel={(event) => { event.preventDefault(); if (!decisionBusy) setPendingDecision(null); }} className="m-auto w-[calc(100%-2rem)] max-w-md bg-surface-1 p-5 text-text-primary shadow-[var(--shadow-dialog)] backdrop:bg-background-canvas/80">
            <h2 id="review-decision-title" className="type-heading-3 text-text-primary">{pendingDecision === "approved" ? "Approve this version?" : "Request changes?"}</h2>
            <p id="review-decision-description" className="mt-2 type-body-medium text-text-secondary">This decision will be recorded for the current version.</p>
            {openCount > 0 ? <p className="mt-3 bg-status-surface-warning p-3 type-caption text-status-warning">There {openCount === 1 ? "is 1 open annotation" : `are ${openCount} open annotations`} on this version. You can still continue.</p> : null}
            {decisionError ? <p role="alert" className="mt-3 type-caption text-status-danger">{decisionError}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" autoFocus disabled={decisionBusy} onClick={() => setPendingDecision(null)} className="h-9 px-3 text-xs text-text-secondary hover:bg-surface-2 disabled:opacity-50">Cancel</button>
              <button type="button" disabled={decisionBusy || !canDecide} onClick={() => void submitDecision()} className="h-9 bg-accent-default px-3 text-xs font-semibold text-text-primary hover:bg-accent-hover disabled:cursor-wait disabled:opacity-50">{decisionBusy ? "Savingâ€¦" : pendingDecision === "approved" ? "Approve version" : "Request changes"}</button>
            </div>
        </dialog>
      ) : null}
    </div>
  );
}

function formatSize(bytes: number) { return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`; }
function formatTime(value: string) { const date = new Date(value); if (Number.isNaN(date.getTime())) return value; return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date); }
function formatCommentTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const elapsed = Math.max(0, Date.now() - date.getTime());
  if (elapsed < 60_000) return "now";
  if (elapsed < 60 * 60_000) return `${Math.floor(elapsed / 60_000)}m ago`;
  if (elapsed < 24 * 60 * 60_000) return `${Math.floor(elapsed / (60 * 60_000))}h ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}
