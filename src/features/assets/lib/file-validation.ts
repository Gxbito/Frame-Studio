export const MAX_ASSET_FILE_SIZE = 25 * 1024 * 1024;

export const ACCEPTED_ASSET_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type AssetFileValidationIssue = "missing" | "empty" | "unsupported_type" | "too_large";

export function validateAssetFile(file: { type: string; size: number } | null | undefined): AssetFileValidationIssue | null {
  if (!file) return "missing";
  if (file.size <= 0) return "empty";
  if (!(ACCEPTED_ASSET_MIME_TYPES as readonly string[]).includes(file.type)) return "unsupported_type";
  if (file.size > MAX_ASSET_FILE_SIZE) return "too_large";
  return null;
}
