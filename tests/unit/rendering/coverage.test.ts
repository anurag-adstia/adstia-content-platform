import { describe, expect, it } from "vitest";

import { findUnrenderedBlocks } from "@/components/blocks/coverage";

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
        contentSections: [
          { contentSection: [{ blockType: "carrierCardWrapper" }, { blockType: "sources" }] },
        ],
      })
    ).toEqual(["carrierCardWrapper"]);
  });

  it("finds blocks embedded in rich text", () => {
    const content = {
      root: { children: [{ type: "block", fields: { blockType: "carrierCardWrapper", id: "x" } }] },
    };
    expect(findUnrenderedBlocks({ content })).toEqual(["carrierCardWrapper"]);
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
        blocks: [{ blockType: "carrierCardWrapper" }],
      })
    ).toEqual(["carrierCardWrapper"]);
  });
});
