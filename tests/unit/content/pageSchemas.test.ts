import { describe, expect, it } from "vitest";

import type { PageMatch } from "@/cms";
import { buildPageSchemas } from "@/lib/content/pageSchemas";

/** JSON-LD the layout adds for Payload pages (src/lib/content/pageSchemas.ts). */

const bio = (text: string) => ({
  root: { children: [{ type: "paragraph", children: [{ type: "text", text }] }] },
});

const author = {
  id: 3,
  name: "John Marshall",
  fullSlug: "authors/john-marshall",
  profileImage: { id: 9, url: "/api/media/file/john.webp", alt: "" },
  shortBio: {
    root: {
      children: [
        { type: "paragraph", children: [{ type: "text", text: "Writer." }] },
        { type: "paragraph", children: [{ type: "text", text: "Chicago." }] },
      ],
    },
  },
};

const match = (collection: string, doc: Record<string, unknown>) =>
  ({ collection, doc: { id: 1, name: "Page", ...doc } }) as unknown as PageMatch;

const types = (schemas: Record<string, unknown>[]) => schemas.map((s) => s["@type"]);

describe("buildPageSchemas", () => {
  it("gives insurance articles Article, Dataset and breadcrumbs", () => {
    const schemas = buildPageSchemas(
      match("insurance-pages", {
        name: "Gap",
        metaTitle: "Gap Insurance Cost",
        metaDescription: "What it costs.",
        fullSlug: "car-insurance/types/gap",
        firstPublishedAt: "2026-08-04T19:49:26.638Z",
        updatedAt: "2026-08-05T10:00:00.000Z",
        author: [author, 7],
        editor: [],
        reviewer: [author],
        breadcrumbs: {
          items: [
            {
              label: "Homeowners",
              link: {
                type: "reference",
                reference: { relationTo: "pages", value: { fullSlug: "car-insurance" } },
              },
            },
            { label: "Gap", link: { type: "custom", url: "/car-insurance/types/gap" } },
            // No link: the site root, as on Storyblok.
            { label: "Types" },
          ],
        },
      })
    );
    expect(types(schemas)).toEqual(["Article", "Dataset", "BreadcrumbList"]);
    expect(schemas[0]).toMatchObject({
      headline: "Gap Insurance Cost",
      datePublished: "2026-08-04T19:49:26.638Z",
      dateModified: "2026-08-05T10:00:00.000Z",
      image: [],
      author: [
        {
          "@type": "Person",
          name: "John Marshall",
          url: "https://affordableplans.net/authors/john-marshall",
          jobTitle: "Expert Writer",
          // Paragraphs joined without a separator, as Storyblok's text extraction did.
          description: "Writer.Chicago.",
        },
      ],
      editor: [],
      mainEntityOfPage: {
        "@id": "https://affordableplans.net/car-insurance/types/gap",
        reviewedBy: [{ name: "John Marshall", jobTitle: "Reviewer" }],
      },
    });
    expect(schemas[1]).toMatchObject({
      name: "Gap Insurance Cost Research Data",
      keywords: ["insurance", "comparison", "rates", "quotes", "research"],
    });
    expect(schemas[2]).toMatchObject({
      itemListElement: [
        // The known label mix-up is corrected, as before.
        { position: 1, name: "Car Insurance", item: "https://affordableplans.net/car-insurance" },
        { position: 2, name: "Gap", item: "https://affordableplans.net/car-insurance/types/gap" },
        { position: 3, name: "Types", item: "https://affordableplans.net/" },
      ],
    });
  });

  it("credits the organization when an article has no author", () => {
    const [article] = buildPageSchemas(match("insurance-pages", { fullSlug: "x" }));
    expect(article.author).toEqual({ "@id": "https://affordableplans.net/#organization" });
  });

  it("gives authors, legal and site pages their own types", () => {
    expect(buildPageSchemas(match("authors", author))).toEqual([
      expect.objectContaining({ "@type": "Person", description: "Writer.Chicago." }),
    ]);
    expect(
      buildPageSchemas(
        match("legal-pages", {
          title: "Privacy Policy",
          fullSlug: "privacy-policy",
          lastUpdated: "2026-12-02T17:39:43.421Z",
        })
      )
    ).toEqual([
      expect.objectContaining({
        "@type": "WebPage",
        name: "Privacy Policy",
        url: "https://affordableplans.net/privacy-policy",
        dateModified: "2026-12-02T17:39:43.421Z",
      }),
    ]);
    expect(types(buildPageSchemas(match("pages", { pageType: "about" })))).toEqual(["AboutPage"]);
    expect(
      buildPageSchemas(
        match("pages", { pageType: "blog", metaTitle: "Knowledge", fullSlug: "knowledge" })
      )
    ).toEqual([
      expect.objectContaining({
        "@type": "CollectionPage",
        name: "Knowledge",
        url: "https://affordableplans.net/knowledge",
      }),
    ]);
    expect(buildPageSchemas(match("pages", { pageType: "home", fullSlug: "home" }))).toEqual([]);
  });

  it("reads short bios as plain text", () => {
    const [person] = buildPageSchemas(match("authors", { ...author, shortBio: bio("Hi.") }));
    expect(person.description).toBe("Hi.");
  });
});
