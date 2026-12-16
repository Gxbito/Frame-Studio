"use client";

import { Check, CircleCheck } from "lucide-react";
import type { ComponentProps } from "react";

import type { AnnotationStatus } from "@/types";
import { cn } from "@/lib/utils";

export interface FeedbackCommentProps extends Omit<ComponentProps<"article">, "children"> {
  annotationNumber: number;
  authorName: string;
  body: string;
  canToggleStatus?: boolean;
  onSelect: () => void;
  onToggleStatus: () => void;
  selected?: boolean;
  status: AnnotationStatus;
  timestamp: string;
  replies?: { id: string; authorName: string; body: string; timestamp: string }[];
}

export function FeedbackComment({
  annotationNumber,
  authorName,
  body,
  canToggleStatus = true,
  className,
  onSelect,
  onToggleStatus,
  selected = false,
  status,
  timestamp,
  replies = [],
  ...props
}: FeedbackCommentProps) {
  const isResolved = status === "resolved";

  return (
    <article
      data-slot="feedback-comment"
      data-selected={selected}
      data-status={status}
      className={cn(
        "group/feedback-comment rounded-md border border-transparent bg-surface-1 px-2.5 py-2",
        "transition-[background-color,border-color,opacity] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
        "hover:bg-surface-1-hover data-[selected=true]:border-accent-default data-[selected=true]:bg-surface-1-hover",
        isResolved && "border-border-subtle bg-background-subtle opacity-60 hover:opacity-80",
        className,
      )}
      {...props}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`Select annotation ${annotationNumber} by ${authorName}`}
        className="block w-full rounded-xs text-left outline-none focus-visible:ring-1 focus-visible:ring-border-focus"
        onClick={onSelect}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-[18px] shrink-0 items-center justify-center rounded-full font-mono text-[10px] leading-none",
              isResolved
                ? "bg-surface-3 text-text-tertiary"
                : "bg-accent-default text-text-primary",
            )}
          >
            {annotationNumber}
          </span>
          <span className="type-label-small min-w-0 flex-1 truncate text-text-primary">
            {authorName}
          </span>
          <time className="type-metadata shrink-0 text-text-disabled">{timestamp}</time>
        </span>
        <span className="type-body-small mt-1.5 block whitespace-pre-wrap text-text-secondary">
          {body}
        </span>
      </button>

      {replies.map((reply) => (
        <div key={reply.id} className="mt-3 border-l border-border-default pl-3 ml-7">
          <div className="flex items-center justify-between gap-2">
            <span className="type-label-small truncate text-text-primary">{reply.authorName}</span>
            <time className="type-metadata shrink-0 text-text-disabled">{reply.timestamp}</time>
          </div>
          <p className="type-body-small mt-1 whitespace-pre-wrap text-text-secondary">{reply.body}</p>
        </div>
      ))}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={!canToggleStatus}
          aria-label={isResolved ? `Reopen annotation ${annotationNumber}` : `Mark annotation ${annotationNumber} resolved`}
          className={cn(
            "inline-flex items-center gap-1 font-mono text-[10px] leading-4 outline-none",
            "focus-visible:underline disabled:cursor-not-allowed disabled:opacity-50",
            isResolved
              ? "text-status-success hover:text-status-success"
              : "text-text-secondary hover:text-text-primary",
          )}
          onClick={onToggleStatus}
        >
          {isResolved ? <><Check aria-hidden="true" className="size-3.5" /> Resolved</> : <><CircleCheck aria-hidden="true" className="size-3" /> Mark resolved</>}
        </button>
      </div>
    </article>
  );
}
