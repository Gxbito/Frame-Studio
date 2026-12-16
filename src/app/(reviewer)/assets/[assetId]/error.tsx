"use client";

export default function ReviewerError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="flex h-dvh flex-col items-center justify-center gap-3 bg-background-base text-center"><h1 className="type-heading-3 text-text-primary">No se pudo cargar el Reviewer</h1><p className="type-caption text-text-tertiary">Verificá tu conexión y tus permisos para este Asset, y volvé a intentarlo.</p><button type="button" onClick={reset} className="h-9 px-3 text-xs text-text-primary hover:bg-surface-1-hover focus-visible:outline-2 focus-visible:outline-border-focus">Intentar de nuevo</button></main>;
}
