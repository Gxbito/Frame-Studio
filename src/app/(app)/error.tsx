"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="m-1 bg-surface-1 px-6 py-16 text-center" role="alert">
      <h1 className="type-heading-3 text-text-primary">Could not load this page</h1>
      <p className="type-body-medium mt-2 text-text-tertiary">Check your connection and try again.</p>
      <button type="button" onClick={reset} className="mt-4 h-9 rounded-sm bg-accent-default px-3 text-[13px] font-semibold text-text-primary hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-border-focus">
        Try again
      </button>
    </section>
  );
}
