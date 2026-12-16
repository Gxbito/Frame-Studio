import { describe, expect, it } from "vitest";

import { ACCEPTED_ASSET_MIME_TYPES, MAX_ASSET_FILE_SIZE, validateAssetFile } from "./file-validation";

describe("validateAssetFile", () => {
  it.each(ACCEPTED_ASSET_MIME_TYPES)("accepts %s", (type) => {
    expect(validateAssetFile({ type, size: 1024 })).toBeNull();
  });

  it("accepts a file exactly at the size limit", () => {
    expect(validateAssetFile({ type: "image/png", size: MAX_ASSET_FILE_SIZE })).toBeNull();
  });

  it("rejects a file over the size limit", () => {
    expect(validateAssetFile({ type: "image/png", size: MAX_ASSET_FILE_SIZE + 1 })).toBe("too_large");
  });

  it("rejects unsupported types and empty files", () => {
    expect(validateAssetFile({ type: "application/pdf", size: 10 })).toBe("unsupported_type");
    expect(validateAssetFile({ type: "image/png", size: 0 })).toBe("empty");
    expect(validateAssetFile(null)).toBe("missing");
  });
});
