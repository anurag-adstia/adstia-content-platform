import type { PageMatch } from "@/cms";
import { absoluteImageUrl } from "@/lib/carriers/schema";
import { generateBreadcrumbSchema, type BreadcrumbItem } from "@/lib/schema.utils";
import type { Author } from "@/payload/payload-types";
import { proxyImage } from "@/utils/proxyImage";

import { linkHref, type LinkValue } from "./links";
import { mediaUrl } from "./media";
import { richTextPlainText } from "./richText";

/**
 * The page's structured data (JSON-LD), added by the site layout: Article and Dataset for
 * insurance articles, Person for authors, AboutPage, CollectionPage for the knowledge hub and
 * archive, WebPage for legal pages, and a BreadcrumbList for pages with breadcrumbs.
 *
 * The same schemas the Storyblok layout built (src/lib/page-schemas.ts), from the Payload
 * document. That code also looked for FAQ and carrier blocks, but only through fields that
 * never hold them, so it never output those; the blocks render their own structured data.
 */

const SITE = "https://affordableplans.net";
const ORGANIZATION = { "@id": `${SITE}/#organization` };

type Schema = Record<string, unknown>;

const image = (value: unknown): string | undefined => {
  const url = mediaUrl(value);
  return url ? absoluteImageUrl(proxyImage(url)) : undefined;
};

const pageUrl = (fullSlug?: string | null) =>
  `${SITE}/${!fullSlug || fullSlug === "home" ? "" : fullSlug}`;

/** A person (author, editor, reviewer) as schema.org Person. */
const person = (author: Author, jobTitle: string): Schema => ({
  "@type": "Person",
  name: author.name,
  url: `${SITE}/${author.fullSlug ?? ""}`,
  image: image(author.profileImage),
  jobTitle,
  description: richTextPlainText(author.shortBio),
  worksFor: ORGANIZATION,
});

const people = (list: (number | Author)[] | null | undefined, jobTitle: string): Schema[] =>
  (list ?? [])
    .filter((item): item is Author => typeof item === "object" && item !== null)
    .map((author) => person(author, jobTitle));

/** "/car-insurance/" → "car-insurance" */
const bare = (path: string) => path.replace(/^\/+|\/+$/g, "");

type BreadcrumbsGroup = { items?: { label?: string | null; link?: unknown }[] | null } | null;

const breadcrumbList = (breadcrumbs: BreadcrumbsGroup | undefined): Schema | null => {
  const items: BreadcrumbItem[] = (breadcrumbs?.items ?? []).map((item) => {
    const href = linkHref(item.link as LinkValue | undefined);
    let label = item.label ?? "";
    // Kept from the Storyblok layout: fixes two known label mix-ups.
    if (bare(href) === "car-insurance" && label.includes("Homeowners")) label = "Car Insurance";
    else if (bare(href) === "home-insurance" && label.includes("Car")) label = "Home Insurance";
    // An item without a link ("#") points at the site root, as on Storyblok.
    return { label, url: href === "/" || href === "#" || !href ? `${SITE}/` : href };
  });
  return items.length ? generateBreadcrumbSchema(items) : null;
};

export function buildPageSchemas(match: PageMatch): Schema[] {
  const schemas: Schema[] = [];
  const context = { "@context": "https://schema.org" };

  switch (match.collection) {
    case "insurance-pages": {
      const doc = match.doc;
      const url = pageUrl(doc.fullSlug);
      const title = doc.metaTitle || doc.name;
      const seoImage = image(doc.seoImage);
      const authors = people(doc.author, "Expert Writer");
      schemas.push({
        ...context,
        "@type": "Article",
        headline: title,
        description: doc.metaDescription ?? undefined,
        image: seoImage ? [seoImage] : [],
        datePublished: doc.firstPublishedAt ?? undefined,
        dateModified: doc.updatedAt || doc.publishedAt || doc.firstPublishedAt || undefined,
        author: authors.length ? authors : ORGANIZATION,
        editor: people(doc.editor, "Editor"),
        publisher: ORGANIZATION,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": url,
          reviewedBy: people(doc.reviewer, "Reviewer"),
        },
      });
      schemas.push({
        ...context,
        "@type": "Dataset",
        name: `${title} Research Data`,
        description: doc.metaDescription || `Comparison and research data for ${title}.`,
        url,
        license: `${SITE}/terms-condition`,
        creator: { ...ORGANIZATION, name: "Affordable Plans" },
        isAccessibleForFree: true,
        // The Storyblok layout read a "vertical" its story never had, so always "insurance".
        keywords: ["insurance", "comparison", "rates", "quotes", "research"],
      });
      break;
    }
    case "authors":
      schemas.push({ ...context, ...person(match.doc, "Expert Writer") });
      break;
    case "legal-pages": {
      const doc = match.doc;
      schemas.push({
        ...context,
        "@type": "WebPage",
        name: doc.metaTitle || doc.title || doc.name,
        description: doc.metaDescription ?? undefined,
        url: pageUrl(doc.fullSlug),
        dateModified: doc.lastUpdated || doc.updatedAt,
        publisher: ORGANIZATION,
      });
      break;
    }
    case "pages": {
      const doc = match.doc;
      if (doc.pageType === "about") {
        schemas.push({ ...context, "@type": "AboutPage", mainEntity: ORGANIZATION });
      } else if (doc.pageType === "blog" || doc.pageType === "archive") {
        schemas.push({
          ...context,
          "@type": "CollectionPage",
          name: doc.metaTitle || doc.name || "Knowledge Center",
          description: doc.metaDescription ?? undefined,
          url: pageUrl(doc.fullSlug),
        });
      }
      break;
    }
    default:
      break;
  }

  const breadcrumbs =
    "breadcrumbs" in match.doc ? (match.doc.breadcrumbs as BreadcrumbsGroup) : undefined;
  const list = breadcrumbList(breadcrumbs);
  if (list) schemas.push(list);

  return schemas;
}
