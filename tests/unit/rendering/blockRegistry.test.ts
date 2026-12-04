import { describe, expect, it } from "vitest";

import { blockRegistry } from "@/components/blocks/registry";
import { blocks } from "@/payload/blocks";

/**
 * Every CMS block needs a renderer. During P2 the registry grows template by template and pages
 * without a native template still go through the Storyblok adapter, so this test only guards
 * against renderers for blocks that do not exist. The final P2 PR (adapter removed) flips
 * REQUIRE_ALL to true, which makes a block without a renderer fail CI.
 */
const REQUIRE_ALL = false;

describe("block registry", () => {
  const slugs = new Set(blocks.map((block) => block.slug));

  it("has no renderers for unknown blocks", () => {
    const unknown = Object.keys(blockRegistry).filter((slug) => !slugs.has(slug));
    expect(unknown).toEqual([]);
  });

  it(REQUIRE_ALL ? "has a renderer for every block" : "lists blocks still without a renderer", () => {
    const missing = [...slugs].filter((slug) => !(slug in blockRegistry)).sort();
    if (REQUIRE_ALL) expect(missing).toEqual([]);
    else console.info(`[P2] ${missing.length}/${slugs.size} blocks without a native renderer`);
  });
});
