import type { ArticleSummary } from '@adstia/sdk';
import type { Author, Page } from '@adstia/types';

import { articleKey } from '@/cms';
import type { BreadcrumbLink } from '@/components/ui/Breadcrumbs';
import type { Byline, Bylines } from '@/components/ui/byline';
import type { TocItem } from '@/components/ui/TableOfContentsView';
import { linkHref, type LinkValue } from '@/lib/content/links';
import { asMedia } from '@/lib/content/media';
import { pagePath } from '@/lib/content/paths';
import { richTextHeading } from '@/lib/content/richText';
import { getRelatedArticles, type Article } from '@/types/relatedArticles';

/** Maps article pages (the insurance and carrier templates) onto the props of the shared views. */
export type ArticleDoc = Page;

/** Article templates: they share fields, related articles and listings. */
export type ArticleTemplate = 'insurance' | 'carrier';

const populated = <T extends object>(values: (number | T)[] | null | undefined): T[] =>
  (values ?? []).filter((value): value is T => typeof value === 'object' && value !== null);

export const bylineFromAuthor = (author: Author): Byline => {
  const image = asMedia(author.profileImage);
  return {
    key: articleKey(author),
    name: author.name,
    href: pagePath(author.path) ?? '#',
    imageUrl: image?.url,
    imageAlt: image?.alt,
  };
};

export const articleBylines = (doc: ArticleDoc): Bylines => ({
  authors: populated(doc.author).map(bylineFromAuthor),
  editors: populated(doc.editor).map(bylineFromAuthor),
  reviewers: populated(doc.reviewer).map(bylineFromAuthor),
});

/** Dates shown with the bylines. "Updated at" is the last editorial update, else the last save. */
export const articleDates = (doc: ArticleDoc) => ({
  lastEditorialUpdate: doc.lastEditorialUpdate ?? doc.updatedAt,
  first_published_at: doc.firstPublishedAt ?? doc.createdAt,
  disableLastUpdated: doc.disableLastUpdated ?? false,
});

/** Breadcrumbs for the hero, or null when the hero should not show them (any page with a hero). */
export const heroBreadcrumbs = (
  doc: Pick<Page, 'heroSection' | 'breadcrumbs'>,
): BreadcrumbLink[] | null => {
  if (!doc.heroSection?.heroBreadcrumb || doc.breadcrumbs?.position === 'footer') return null;
  return (doc.breadcrumbs?.items ?? []).map((item, index) => ({
    key: item.id ?? String(index),
    label: item.label,
    href: linkHref(item.link as LinkValue | undefined),
  }));
};

type ContentGroup = NonNullable<ArticleDoc['contentSections']>[number];

/** Table of contents of one content group: its sections marked for it, titled by their h2. */
export const tocItems = (group: ContentGroup): TocItem[] =>
  (group.contentSection ?? []).flatMap((block) => {
    if (block.blockType !== 'contentSection' || !block.includeTableContent || !block.anchor)
      return [];
    const title = richTextHeading(block.content);
    return title ? [{ anchor: block.anchor, title }] : [];
  });

const toArticle = (summary: ArticleSummary): Article => {
  const imageUrl = asMedia(summary.seoImage)?.url;
  return {
    uuid: articleKey(summary),
    title: summary.name,
    path: pagePath(summary.path) ?? '/',
    featuredImage: imageUrl ? { filename: imageUrl } : undefined,
    lastUpdated:
      summary.lastEditorialUpdate ?? summary.firstPublishedAt ?? summary.publishedAt ?? undefined,
    component: summary.template,
    productType: summary.productType ?? '',
  };
};

/**
 * The related articles of a page, chosen here on the server: up to six articles of the same
 * template (an insurance page picks from insurance pages, a carrier page from carriers), the
 * manual picks first in manual mode. Only those six go to the page, not every candidate
 * (docs/architecture/performance.md).
 */
export function relatedArticlesProps(
  doc: ArticleDoc,
  summaries: ArticleSummary[],
): { related: Article[]; layout: 'list' | 'grid' } {
  const { current, allArticles } = relatedCandidates(doc, summaries);
  return {
    related: getRelatedArticles({
      current: {
        ...current,
        manualRelatedArticles:
          current.relatedMode === 'manual' ? current.manualRelatedArticles : [],
      },
      allArticles,
      limit: 6,
    }),
    layout: current.relatedCardLayout ?? 'list',
  };
}

/** The current page and the candidates, as the related-articles matcher reads them. */
export const relatedCandidates = (doc: ArticleDoc, summaries: ArticleSummary[]) => ({
  current: {
    uuid: articleKey(doc),
    title: doc.metaTitle || doc.name,
    path: pagePath(doc.path) ?? '/',
    component: doc.template,
    productType: doc.productType ?? '',
    relatedMode: doc.relatedMode ?? undefined,
    manualRelatedArticles: (doc.manualRelatedArticles ?? []).flatMap((ref) =>
      typeof ref === 'object' ? [articleKey(ref)] : [],
    ),
    relatedCardLayout: doc.relatedCardLayout ?? undefined,
    lastUpdated: doc.lastEditorialUpdate ?? undefined,
  },
  allArticles: summaries.filter((summary) => summary.template === doc.template).map(toArticle),
});
