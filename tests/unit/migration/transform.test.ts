import type { Block } from "payload";
import { describe, expect, it } from "vitest";

import { blocks } from "@/payload/blocks";
import { InsurancePages } from "@/payload/collections/InsurancePages";
import { Pages } from "@/payload/collections/Pages";

import {
  sharedUids,
  splitFullSlug,
  toIsoDate,
  transformStory,
} from "../../../scripts/migrate-storyblok/transform";
import type { SnapshotStory } from "../../../scripts/migrate-storyblok/types";

/** Storyblok story → Payload data (scripts/migrate-storyblok/transform.ts), on the real models. */

const AUTHOR = { collection: "authors", id: 3 };
const GEICO = { collection: "carrier-pages", id: 7 };

const run = (
  story: Partial<SnapshotStory> & { content: Record<string, unknown> },
  fields = InsurancePages.fields
) => {
  const warnings: string[] = [];
  const data = transformStory(
    {
      id: 1,
      uuid: "story-uuid",
      name: "Gap insurance",
      slug: "gap",
      full_slug: "car-insurance/gap",
      created_at: "2025-01-01T00:00:00.000Z",
      updated_at: "2026-02-02T10:00:00.000Z",
      published_at: "2026-02-01T00:00:00.000Z",
      first_published_at: "2025-01-02T00:00:00.000Z",
      tag_list: ["reviews"],
      ...story,
    } as SnapshotStory,
    fields,
    {
      blocks: blocks as Block[],
      resolvers: {
        media: (asset) => (asset.id === 11 ? 101 : undefined),
        story: (uuid) => ({ "author-uuid": AUTHOR, "geico-uuid": GEICO })[uuid],
        path: () => undefined,
      },
      warn: (where, message) => warnings.push(`${where}: ${message}`),
    }
  ) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- test inspection
  return { data, warnings };
};

const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("story fields", () => {
  it("splits the path and keeps the Storyblok identity and dates", () => {
    const { data } = run({
      content: { component: "insurancePage", lastEditorialUpdate: "2020-01-01" },
    });
    expect(data).toMatchObject({
      name: "Gap insurance",
      parentPath: "car-insurance",
      slug: "gap",
      storyblokUuid: "story-uuid",
      firstPublishedAt: "2025-01-02T00:00:00.000Z",
      publishedAt: "2026-02-01T00:00:00.000Z",
      storyTags: ["reviews"],
      createdAt: "2025-01-01T00:00:00.000Z",
      // The editors' own date (related-article cards read it); the page falls back to updatedAt.
      lastEditorialUpdate: "2020-01-01T00:00:00.000Z",
    });
  });

  it("splits paths", () => {
    expect(splitFullSlug("car-insurance/")).toEqual({ parentPath: null, slug: "car-insurance" });
    expect(splitFullSlug("home")).toEqual({ parentPath: null, slug: "home" });
    expect(splitFullSlug("a/b/c")).toEqual({ parentPath: "a/b", slug: "c" });
  });

  it("reads Storyblok dates as UTC", () => {
    expect(toIsoDate("2025-12-25 08:30")).toBe("2025-12-25T08:30:00.000Z");
    expect(toIsoDate("2025-12-25")).toBe("2025-12-25T00:00:00.000Z");
    expect(toIsoDate("")).toBeNull();
  });
});

describe("content", () => {
  it("converts slots, links, references, selects and plugins", () => {
    const { data, warnings } = run({
      content: {
        component: "insurancePage",
        productType: "car",
        relatedMode: "",
        author: ["author-uuid", "missing-uuid"],
        heroSection: [
          {
            component: "heroSection",
            heading: "Gap",
            heroType: "hero-2",
            image: { id: 11, filename: "https://a.storyblok.com/f/1/hero.png" },
          },
        ],
        breadcrumbs: [
          {
            component: "breadcrumbs",
            position: "hero",
            items: [
              {
                _uid: "b1",
                component: "breadcrumb_item",
                label: "Geico",
                link: {
                  fieldtype: "multilink",
                  linktype: "story",
                  id: "geico-uuid",
                  cached_url: "x",
                },
              },
            ],
          },
        ],
        unknownField: "something",
      },
    });
    expect(data.heroSection).toMatchObject({ heading: "Gap", heroType: "hero-2", image: 101 });
    expect(data.breadcrumbs.items).toEqual([
      expect.objectContaining({
        id: "b1",
        label: "Geico",
        link: {
          type: "reference",
          reference: { relationTo: "carrier-pages", value: 7 },
          newTab: false,
          anchor: null,
        },
      }),
    ]);
    expect(data.author).toEqual([3]);
    expect(data.productType).toBe("car");
    expect(data.relatedMode).toBeNull();
    expect(warnings).toEqual([
      "car-insurance/gap: author: reference to a story that is not migrated (missing-uuid); dropped",
      'car-insurance/gap: "insurancePage.unknownField" has no field in Payload; dropped',
    ]);
  });

  it("turns a content section in rich text into nestedContentSection, and cleared card styles into border", () => {
    const { data } = run({
      content: {
        component: "insurancePage",
        contentSections: [
          {
            _uid: "w1",
            component: "contentSectionWrapper",
            contentSection: [
              {
                _uid: "c1",
                component: "contentSection",
                anchor: "a",
                content: doc({
                  type: "blok",
                  attrs: {
                    body: [
                      { _uid: "n1", component: "contentSection", content: doc() },
                      {
                        _uid: "k1",
                        component: "cardsWrapper",
                        cardsStyle: "",
                        cardGrid: "3",
                        cards: [],
                      },
                    ],
                  },
                }),
              },
              {
                _uid: "s1",
                component: "smallCarrierCardGrid",
              },
            ],
          },
        ],
      },
    });
    const section = data.contentSections[0].contentSection;
    expect(section).toHaveLength(1); // smallCarrierCardGrid is not allowed in content sections
    const nodes = section[0].content.root.children;
    expect(nodes.map((n: { fields: { blockType: string } }) => n.fields.blockType)).toEqual([
      "nestedContentSection",
      "cardsWrapper",
    ]);
    expect(nodes[1].fields).toMatchObject({ cardsStyle: "border", cardGrid: "3" });
  });

  it("reads the about page's sections into aboutSections", () => {
    const { data, warnings } = run(
      {
        full_slug: "about",
        content: {
          component: "aboutPage",
          sections: [
            {
              _uid: "g1",
              component: "sectionsWrapper",
              type: "row",
              layout: "2",
              bgColor: "medium",
              sectionWrapper: [
                { _uid: "s1", component: "sections", headline: "Story", subheadline: "" },
              ],
            },
          ],
        },
      },
      Pages.fields
    );
    expect(data.pageType).toBe("about");
    expect(data.sections).toBeUndefined(); // the homepage field is not read
    expect(data.aboutSections).toEqual([
      {
        id: "g1",
        type: "row",
        layout: "2",
        bgColor: "medium",
        sectionWrapper: [
          expect.objectContaining({ id: "s1", headline: "Story", subheadline: null }),
        ],
      },
    ]);
    expect(warnings).toEqual([]);
  });

  it("keeps Storyblok _uids as ids, also with Payload's sanitized id fields", () => {
    // payload.config sanitizes every block and array to include an `id` field.
    const idField = { name: "id", type: "text" } as const;
    const withIds = (list: Block[]) =>
      list.map((b) => ({ ...b, fields: [idField, ...b.fields] })) as Block[];
    const warnings: string[] = [];
    const data = transformStory(
      {
        id: 1,
        uuid: "u",
        name: "N",
        slug: "n",
        full_slug: "n",
        created_at: "2025-01-01T00:00:00.000Z",
        updated_at: "2025-01-01T00:00:00.000Z",
        published_at: null,
        first_published_at: null,
        tag_list: [],
        content: {
          component: "insurancePage",
          contentSections: [
            {
              _uid: "w1",
              component: "contentSectionWrapper",
              contentSection: [
                { _uid: "s1", component: "sources" },
                { _uid: "copied", component: "sources" },
                { _uid: "copied", component: "sources" },
              ],
            },
          ],
        },
      } as SnapshotStory,
      InsurancePages.fields.map((f) =>
        "name" in f && f.name === "contentSections" && f.type === "array"
          ? { ...f, fields: [idField, ...f.fields] }
          : f
      ),
      {
        blocks: withIds(blocks as Block[]),
        resolvers: { media: () => undefined, story: () => undefined, path: () => undefined },
        warn: (where, message) => warnings.push(`${where}: ${message}`),
        // "copied" is also used by another story.
        sharedUids: sharedUids([{ content: { _uid: "copied" } }, { content: { _uid: "copied" } }]),
      }
    ) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- test inspection
    expect(data.contentSections[0].id).toBe("w1");
    // Unique _uids are kept; a shared one gets the story id, a repeat in the story a counter.
    expect(data.contentSections[0].contentSection).toMatchObject([
      { blockType: "sources", id: "s1" },
      { blockType: "sources", id: "copied-1" },
      { blockType: "sources", id: "copied-1-2" },
    ]);
  });
});
