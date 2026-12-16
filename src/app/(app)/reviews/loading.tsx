export default function ReviewsLoading() {
  return (
    <section role="status" aria-label="Loading reviews" className="space-y-4">
      <span className="sr-only">Loading reviews…</span>
      <div className="h-8 w-36 animate-pulse rounded-sm bg-surface-2" />
      <div className="h-10 w-full animate-pulse border-b border-border-subtle bg-surface-1" />
      <div className="h-[420px] animate-pulse rounded-sm bg-surface-1" />
    </section>
  );
}
