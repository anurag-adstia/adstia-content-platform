import { describe, expect, it } from "vitest";

import { normalizePath, slugify } from "@/payload/fields/page";

describe("slugify", () => {
  it.each([
    ["Gap Insurance: What's Covered?", "gap-insurance-whats-covered"],
    ["  Café   Insurance  ", "cafe-insurance"],
    ["GEICO vs. Progressive (2026)", "geico-vs-progressive-2026"],
    ["---", null],
    ["", null],
    [undefined, null],
  ])("%j → %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});

describe("normalizePath", () => {
  it.each([
    ["/car-insurance/types/", "car-insurance/types"],
    ["  home ", "home"],
    ["///", null],
    ["", null],
    [42, null],
  ])("%j → %j", (input, expected) => {
    expect(normalizePath(input)).toBe(expected);
  });
});
