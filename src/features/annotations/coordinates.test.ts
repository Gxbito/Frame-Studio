import { describe, expect, it } from "vitest";

import { normalizeImagePoint } from "./coordinates";

describe("normalizeImagePoint", () => {
  const bounds = { left: 100, top: 50, width: 400, height: 200 };

  it("converts image-relative pixels to normalized coordinates", () => {
    expect(normalizeImagePoint(300, 150, bounds)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("clamps points to the image bounds", () => {
    expect(normalizeImagePoint(50, 300, bounds)).toEqual({ x: 0, y: 1 });
  });

  it("returns null when the rendered image has no measurable area", () => {
    expect(normalizeImagePoint(100, 50, { ...bounds, width: 0 })).toBeNull();
  });
});
