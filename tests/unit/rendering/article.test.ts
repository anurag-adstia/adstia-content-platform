import { describe, expect, it } from "vitest";

import {
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  tocItems,
  type ArticleDoc,
} from "@/components/templates/article";

const page = (data: Partial<ArticleDoc>): ArticleDoc =>
  ({
    id: 7,
    name: "Gap insurance",
    fullSlug: "car-insurance/gap",
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2026-02-02T00:00:00.000Z",
    ...data,
  }) as ArticleDoc;

describe("articleDates", () => {
  it("uses the editorial date, falling back to the last save", () => {
    expect(
      articleDates(page({ lastEditorialUpdate: "2025-06-01T00:00:00.000Z" })).lastEditorialUpdate
    ).toBe("2025-06-01T00:00:00.000Z");
    expect(articleDates(page({})).lastEditorialUpdate).toBe("2026-02-02T00:00:00.000Z");
  });

  it("uses the first publish date, falling back to creation", () => {
    expect(articleDates(page({})).first_published_at).toBe("2025-01-01T00:00:00.000Z");
    expect(articleDates(page({ firstPublishedAt: "2025-03-03" })).first_published_at).toBe(
      "2025-03-03"
    );
  });
});

describe("heroBreadcrumbs", () => {
  const items = [
    {
      id: "a",
      label: "Car Insurance",
      link: {
        type: "reference" as const,
        reference: {
          relationTo: "insurance-pages" as const,
          value: { fullSlug: "car-insurance" } as never,
        },
      },
    },
    { id: "b", label: "Gap" },
  ];

  it("maps items to links when the hero shows breadcrumbs", () => {
    expect(
      heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: true }, breadcrumbs: { items } }))
    ).toEqual([
      { key: "a", label: "Car Insurance", href: "/car-insurance" },
      { key: "b", label: "Gap", href: "#" },
    ]);
  });

  it("is null when hidden by the hero or placed in the footer", () => {
    expect(
      heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: false }, breadcrumbs: { items } }))
    ).toBeNull();
    expect(
      heroBreadcrumbs(
        page({ heroSection: { heroBreadcrumb: true }, breadcrumbs: { position: "footer", items } })
      )
    ).toBeNull();
  });

  it("is an empty trail (not null) when shown without items, like Storyblok", () => {
    expect(heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: true } }))).toEqual([]);
  });
});

describe("tocItems", () => {
  const h2 = (title: string) => ({
    root: { children: [{ type: "heading", tag: "h2", children: [{ type: "text", text: title }] }] },
  });

  it("lists marked content sections with an anchor and an h2", () => {
    const group = {
      contentSection: [
        {
          blockType: "contentSection",
          anchor: "what",
          includeTableContent: true,
          content: h2("What it is"),
        },
        {
          blockType: "contentSection",
          anchor: "skip",
          includeTableContent: false,
          content: h2("Hidden"),
        },
        { blockType: "contentSection", includeTableContent: true, content: h2("No anchor") },
        { blockType: "contentSection", anchor: "noh2", includeTableContent: true, content: null },
        { blockType: "sources", title: "Sources" },
      ],
    } as never;
    expect(tocItems(group)).toEqual([{ anchor: "what", title: "What it is" }]);
  });
});

describe("relatedArticlesProps", () => {
  it("keys articles by Storyblok UUID when migrated, so manual picks match", () => {
    const picked = { id: 9, storyblokUuid: "sb-9", name: "Picked" };
    const props = relatedArticlesProps(
      "insurance-pages",
      page({
        storyblokUuid: "sb-7",
        relatedMode: "manual",
        manualRelatedArticles: [
          { relationTo: "insurance-pages", value: picked as never },
          { relationTo: "carrier-pages", value: 3 },
        ],
      }),
      [
        {
          key: "sb-9",
          collection: "insurance-pages",
          title: "Picked",
          fullSlug: "p",
          productType: "car",
          imageUrl: "/m.png",
          lastUpdated: null,
        },
      ]
    );
    expect(props.current.uuid).toBe("sb-7");
    expect(props.current.manualRelatedArticles).toEqual(["sb-9"]);
    expect(props.allArticles[0]).toMatchObject({
      uuid: "sb-9",
      featuredImage: { filename: "/m.png" },
      component: "insurancePage",
    });
  });

  it("matches carrier pages against carrier pages, as the Storyblok carrier template did", () => {
    const props = relatedArticlesProps("carrier-pages", page({ id: 4 }), [
      {
        key: "payload-carrier-pages-5",
        collection: "carrier-pages",
        title: "Allstate",
        fullSlug: "car-insurance/companies/allstate",
        productType: "car",
        imageUrl: null,
        lastUpdated: null,
      },
    ]);
    expect(props.current).toMatchObject({
      uuid: "payload-carrier-pages-4",
      component: "carrierPage",
    });
    expect(props.allArticles[0]).toMatchObject({ component: "carrierPage" });
  });
});
