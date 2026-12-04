import type { ArticleCollection, ArticleSummary } from "@/cms";
import { articleKey } from "@/cms";
import type { BreadcrumbLink } from "@/components/ui/Breadcrumbs";
import type { Byline, Bylines } from "@/components/ui/byline";
import type { TocItem } from "@/components/ui/TableOfContentsView";
import { linkHref, type LinkValue } from "@/lib/content/links";
import { asMedia } from "@/lib/content/media";
import { pagePath } from "@/lib/content/paths";
import { richTextHeading } from "@/lib/content/richText";
import type { Author, CarrierPage, InsurancePage, Page } from "@/payload/payload-types";
import type { Article } from "@/types/relatedArticles";

/**
 * Maps article pages (insurance and carrier pages share their fields) onto the neutral props of
 * the shared views. The Storyblok equivalents live next to each view (…FromStory).
 */
export type ArticleDoc = InsurancePage | CarrierPage;

const populated = <T extends object>(values: (number | T)[] | null | undefined): T[] =>
  (values ?? []).filter((value): value is T => typeof value === "object" && value !== null);

export const bylineFromAuthor = (author: Author): Byline => {
  const image = asMedia(author.profileImage);
  return {
    key: articleKey("authors", author),
    name: author.name,
    href: pagePath(author.fullSlug) ?? "#",
    imageUrl: image?.url,
    imageAlt: image?.alt,
  };
};

export const articleBylines = (doc: ArticleDoc): Bylines => ({
  authors: populated(doc.author).map(bylineFromAuthor),
  editors: populated(doc.editor).map(bylineFromAuthor),
  reviewers: populated(doc.reviewer).map(bylineFromAuthor),
});

/**
 * Dates shown with the bylines. "Updated at" is the page's last editorial update, falling back
 * to its last save. (Storyblok always showed the story's updated_at. The migration keeps each
 * story's updated_at as updatedAt and the editors' own date as lastEditorialUpdate, so the 96
 * articles without one show the same date as before; the 2 with one now show it. §6.1.)
 */
export const articleDates = (doc: ArticleDoc) => ({
  lastEditorialUpdate: doc.lastEditorialUpdate ?? doc.updatedAt,
  first_published_at: doc.firstPublishedAt ?? doc.createdAt,
  disableLastUpdated: doc.disableLastUpdated ?? false,
});

/** Breadcrumbs for the hero, or null when the hero should not show them (any page with a hero). */
export const heroBreadcrumbs = (
  doc: Pick<ArticleDoc | Page, "heroSection" | "breadcrumbs">
): BreadcrumbLink[] | null => {
  if (!doc.heroSection?.heroBreadcrumb || doc.breadcrumbs?.position === "footer") return null;
  return (doc.breadcrumbs?.items ?? []).map((item, index) => ({
    key: item.id ?? String(index),
    label: item.label,
    href: linkHref(item.link as LinkValue | undefined),
  }));
};

type ContentGroup = NonNullable<ArticleDoc["contentSections"]>[number];

/** Table of contents of one content group: its sections marked for it, titled by their h2. */
export const tocItems = (group: ContentGroup): TocItem[] =>
  (group.contentSection ?? []).flatMap((block) => {
    if (block.blockType !== "contentSection" || !block.includeTableContent || !block.anchor)
      return [];
    const title = richTextHeading(block.content);
    return title ? [{ anchor: block.anchor, title }] : [];
  });

/** The Storyblok content type of each collection (related-article matching scores it). */
const STORYBLOK_COMPONENT: Record<ArticleCollection, string> = {
  "insurance-pages": "insurancePage",
  "carrier-pages": "carrierPage",
};

const toArticle = (summary: ArticleSummary): Article => ({
  uuid: summary.key,
  title: summary.title,
  fullSlug: summary.fullSlug,
  featuredImage: summary.imageUrl ? { filename: summary.imageUrl } : undefined,
  lastUpdated: summary.lastUpdated ?? undefined,
  component: STORYBLOK_COMPONENT[summary.collection],
  productType: summary.productType ?? "",
});

/** Props for RelatedArticles: the current page and the candidate articles. */
export const relatedArticlesProps = (
  collection: ArticleCollection,
  doc: ArticleDoc,
  summaries: ArticleSummary[]
) => ({
  current: {
    uuid: articleKey(collection, doc),
    title: doc.metaTitle || doc.name,
    fullSlug: doc.fullSlug ?? "",
    component: STORYBLOK_COMPONENT[collection],
    productType: doc.productType ?? "",
    relatedMode: doc.relatedMode ?? undefined,
    manualRelatedArticles: (doc.manualRelatedArticles ?? []).flatMap((ref) =>
      typeof ref.value === "object" ? [articleKey(ref.relationTo, ref.value)] : []
    ),
    relatedCardLayout: doc.relatedCardLayout ?? undefined,
    lastUpdated: doc.lastEditorialUpdate ?? undefined,
  },
  allArticles: summaries.map(toArticle),
});
