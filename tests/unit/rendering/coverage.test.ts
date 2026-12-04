import { describe, expect, it } from "vitest";

import { findUnrenderedBlocks } from "@/components/blocks/coverage";

/**
 * Every CMS block has a renderer now, so the tests use a made-up block type (as if a block were
 * added to the CMS before its renderer).
 */
const UNKNOWN = "unknownBlock";

describe("findUnrenderedBlocks", () => {
  it("is empty when every block has a renderer", () => {
    expect(
      findUnrenderedBlocks({
        pageSection: [{ blockType: "pageSection", innerSection: [{ blockType: "tabs" }] }],
      })
    ).toEqual([]);
  });

  it("finds blocks in blocks fields, groups and arrays", () => {
    expect(
      findUnrenderedBlocks({
        heroSection: { button: [{ blockType: "button" }] },
        contentSections: [{ contentSection: [{ blockType: UNKNOWN }, { blockType: "sources" }] }],
      })
    ).toEqual([UNKNOWN]);
  });

  it("finds blocks embedded in rich text", () => {
    const content = {
      root: { children: [{ type: "block", fields: { blockType: UNKNOWN, id: "x" } }] },
    };
    expect(findUnrenderedBlocks({ content })).toEqual([UNKNOWN]);
  });

  it("ignores blocks of populated documents (authors, related articles)", () => {
    const author = {
      id: 1,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      fullBio: { root: { children: [{ type: "block", fields: { blockType: "simpleTable" } }] } },
    };
    expect(findUnrenderedBlocks({ author: [author] })).toEqual([]);
  });

  it("checks the page itself even though it is a document", () => {
    expect(
      findUnrenderedBlocks({
        id: 1,
        createdAt: "x",
        updatedAt: "x",
        blocks: [{ blockType: UNKNOWN }],
      })
    ).toEqual([UNKNOWN]);
  });
});
