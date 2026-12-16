import { describe, expect, it } from "vitest";
import sharp from "sharp";

import { getValidatedImageMetadata } from "./image-metadata";

async function createOnePixelPng() {
  return sharp({ create: { width: 1, height: 1, channels: 3, background: "white" } }).png().toBuffer();
}

describe("getValidatedImageMetadata", () => {
  it("reads dimensions and MIME type from the image contents", async () => {
    const onePixelPng = await createOnePixelPng();
    await expect(getValidatedImageMetadata(onePixelPng, "image/png")).resolves.toMatchObject({ mimeType: "image/png", width: 1, height: 1 });
  });

  it("rejects a MIME type that does not match the image contents", async () => {
    const onePixelPng = await createOnePixelPng();
    await expect(getValidatedImageMetadata(onePixelPng, "image/jpeg")).rejects.toThrow("no coincide");
  });

  it("rejects corrupt image data", async () => {
    await expect(getValidatedImageMetadata(Buffer.from("not an image"), "image/png")).rejects.toThrow();
  });
});
