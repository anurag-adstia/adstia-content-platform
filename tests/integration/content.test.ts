import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";

import { getTestPayload } from "./helpers";

let payload: Payload;

beforeAll(async () => {
  payload = await getTestPayload();
});

const paragraph = (value: string) => ({
  type: "paragraph",
  version: 1,
  direction: "ltr" as const,
  format: "" as const,
  indent: 0,
  textFormat: 0,
  children: [
    { type: "text", version: 1, text: value, format: 0, mode: "normal", style: "", detail: 0 },
  ],
});

/** A block embedded in rich text, as Lexical stores it. */
const blockNode = (id: string, fields: Record<string, unknown>) => ({
  type: "block",
  version: 2,
  format: "" as const,
  fields: { id, blockName: "", ...fields },
});

type LexicalNode = { type: string; version: number; [key: string]: unknown };

/** Lexical document from top-level nodes. */
const doc = (...children: LexicalNode[]) => ({
  root: {
    type: "root",
    version: 1,
    direction: "ltr" as const,
    format: "" as const,
    indent: 0,
    children,
  },
});

const text = (value: string) => doc(paragraph(value));

describe("content round-trips through the migrated schema", () => {
  it("stores blocks embedded in a content section's rich text", async () => {
    const created = await payload.create({
      collection: "insurance-pages",
      data: {
        name: "Nested Content",
        parentPath: "nested",
        _status: "published",
        contentSections: [
          {
            bgColor: "light",
            contentSection: [
              {
                blockType: "contentSection",
                anchor: "prices",
                content: doc(
                  paragraph("Average prices:"),
                  blockNode("64b000000000000000000001", {
                    blockType: "simpleTable",
                    title: "Prices",
                    table_data: {
                      thead: [{ value: "Carrier" }, { value: "Price" }],
                      tbody: [{ body: [{ value: "GEICO" }, { value: "$50" }] }],
                    },
                  }),
                  blockNode("64b000000000000000000002", {
                    blockType: "faq",
                    faqItem: [{ question: "Is it covered?", answer: text("Yes.") }],
                  })
                ),
              },
            ],
          },
        ],
      },
    });

    const read = await payload.findByID({ collection: "insurance-pages", id: created.id, depth: 0 });
    const section = read.contentSections?.[0]?.contentSection?.[0];
    expect(section?.blockType).toBe("contentSection");
    const nodes = (section?.blockType === "contentSection" ? section.content?.root.children : []) ?? [];
    const embedded = nodes.filter((n) => n.type === "block") as unknown as {
      fields: { blockType: string; table_data?: { tbody?: { body?: { value?: string }[] }[] } };
    }[];
    expect(embedded.map((n) => n.fields.blockType)).toEqual(["simpleTable", "faq"]);
    expect(embedded[0]?.fields.table_data?.tbody?.[0]?.body?.[1]?.value).toBe("$50");
  });

  it("creates and reads one document in every collection", async () => {
    const author = await payload.create({
      collection: "authors",
      data: { name: "Round Trip Author", _status: "published" },
    });
    const docs = await Promise.all([
      payload.create({
        collection: "pages",
        data: { name: "About", slug: "about-us", pageType: "about", _status: "published" },
      }),
      payload.create({
        collection: "carrier-pages",
        data: {
          name: "GEICO",
          parentPath: "car-insurance/companies",
          author: [author.id],
          _status: "published",
        },
      }),
      payload.create({
        collection: "legal-pages",
        data: { name: "Terms", title: "Terms of Use", content: text("Terms."), _status: "published" },
      }),
    ]);
    for (const doc of [author, ...docs]) expect(doc.id).toBeDefined();

    const carrier = await payload.findByID({ collection: "carrier-pages", id: docs[1].id, depth: 1 });
    expect(carrier.author?.[0]).toMatchObject({ name: "Round Trip Author" });
  });

  it("reads and writes both globals", async () => {
    await payload.updateGlobal({
      slug: "site-navigation",
      data: { mainMenu: [{ label: "Car", link: { type: "custom", url: "/car-insurance" } }] },
    });
    const nav = await payload.findGlobal({ slug: "site-navigation" });
    expect(nav.mainMenu?.[0]?.label).toBe("Car");

    await payload.updateGlobal({ slug: "site-schema", data: { name: "Affordable Plans" } });
    expect((await payload.findGlobal({ slug: "site-schema" })).name).toBe("Affordable Plans");
  });
});
