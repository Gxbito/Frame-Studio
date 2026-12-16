import { describe, expect, it } from "vitest";

import { getNextVersionNumber } from "./versioning";

describe("getNextVersionNumber", () => {
  it.each([[null, 1], [undefined, 1], [0, 1], [1, 2], [12, 13], [-4, 1]] as const)(
    "returns the next positive number after %s",
    (current, expected) => expect(getNextVersionNumber(current)).toBe(expected),
  );
});
