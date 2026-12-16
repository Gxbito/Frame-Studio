export function getNextVersionNumber(latestVersionNumber: number | null | undefined): number {
  return Math.max(0, latestVersionNumber ?? 0) + 1;
}
