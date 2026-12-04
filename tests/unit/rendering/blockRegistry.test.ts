import { describe, expect, it } from "vitest";

import { blockRegistry } from "@/components/blocks/registry";
import { blocks } from "@/payload/blocks";

/**
 * Every CMS block needs a renderer, and every renderer a CMS block. (The registry's type checks
 * the same; this also covers blocks configured without generated types.)
 */
describe("block registry", () => {
  const slugs = new Set(blocks.map((block) => block.slug));

  it("has no renderers for unknown blocks", () => {
    const unknown = Object.keys(blockRegistry).filter((slug) => !slugs.has(slug));
    expect(unknown).toEqual([]);
  });

  it("has a renderer for every block", () => {
    const missing = [...slugs].filter((slug) => !(slug in blockRegistry)).sort();
    expect(missing).toEqual([]);
  });
});
