export default function AppLoading() {
  return (
    <div className="space-y-4 p-1" role="status" aria-label="Loading Frame Studio">
      <span className="sr-only">Loading…</span>
      <div className="h-7 w-40 animate-pulse rounded-sm bg-surface-2" />
      <div className="h-9 w-full animate-pulse rounded-sm bg-surface-1" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-64 animate-pulse rounded-sm bg-surface-1" />
        <div className="h-64 animate-pulse rounded-sm bg-surface-1" />
      </div>
    </div>
  );
}
