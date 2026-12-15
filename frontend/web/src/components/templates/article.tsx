import type { ArticleSummary } from '@adstia/sdk';
import type { Author, Page } from '@adstia/types';

import { articleKey } from '@/cms';
import type { BreadcrumbLink } from '@/components/ui/Breadcrumbs';
import type { Byline, Bylines } from '@/components/ui/byline';
import type { TocItem } from '@/components/ui/TableOfContentsView';
import { linkHref, type LinkValue } from '@/lib/content/links';
import { asMedia } from '@/lib/content/media';
import { pageTypeKey } from '@/lib/content/pageType';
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

/** A group of content blocks: a page's content section group, or an Article body block's. */
export type ContentGroup = NonNullable<ArticleDoc['contentSections']>[number];

/** "What it's for?" → "what-its-for" (the CMS's slug rules, lib/paths.ts). */
const anchorSlug = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const ownAnchor = (block: object): string =>
  'anchor' in block && typeof block.anchor === 'string' ? block.anchor.trim() : '';

/**
 * The groups with an anchor for every section marked for the table of contents that has an h2
 * but no anchor of its own: made from the heading, unique on the page (an anchor an editor typed
 * is never changed). The section's id and its contents link both use it.
 */
export const withTocAnchors = (
  groups: readonly ContentGroup[] | null | undefined,
): ContentGroup[] => {
  const list = [...(groups ?? [])];
  const used = new Set(
    list.flatMap((group) => (group.contentSection ?? []).map(ownAnchor)).filter(Boolean),
  );
  const derive = (title: string): string => {
    const base = anchorSlug(title) || 'section';
    let anchor = base;
    for (let n = 2; used.has(anchor); n++) anchor = `${base}-${n}`;
    used.add(anchor);
    return anchor;
  };
  return list.map((group) => {
    if (!group.contentSection?.length) return group;
    let changed = false;
    const contentSection = group.contentSection.map((block) => {
      if (block.blockType !== 'contentSection' || !block.includeTableContent || ownAnchor(block))
        return block;
      const title = richTextHeading(block.content);
      if (!title) return block;
      changed = true;
      return { ...block, anchor: derive(title) };
    });
    return changed ? { ...group, contentSection } : group;
  });
};

/** Table of contents of one content group: its sections marked for it, titled by their h2. */
export const tocItems = (group: ContentGroup): TocItem[] =>
  (group.contentSection ?? []).flatMap((block) => {
    const anchor = ownAnchor(block);
    if (block.blockType !== 'contentSection' || !block.includeTableContent || !anchor) return [];
    const title = richTextHeading(block.content);
    return title ? [{ anchor, title }] : [];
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
    component: pageTypeKey(summary),
    productType: summary.productType ?? '',
  };
};

/**
 * The related articles of a page, chosen here on the server: up to six articles of the same
 * page type (an insurance page picks from insurance pages, a carrier page from carriers), the
 * manual picks first in manual mode. Only those six go to the page, not every candidate
 * (docs/architecture/performance.md).
 */
export function relatedArticlesProps(
  doc: ArticleDoc,
  summaries: ArticleSummary[],
  settings: RelatedSettings = doc,
): { related: Article[]; layout: 'list' | 'grid' } {
  const { current, allArticles } = relatedCandidates(doc, summaries, settings);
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

/**
 * How related articles are chosen: the page's own fields, or an Article body block's (the same
 * names, dynamic-pages.md §3).
 */
export type RelatedSettings = Pick<
  Page,
  'relatedMode' | 'manualRelatedArticles' | 'relatedCardLayout'
>;

/** The current page and the candidates, as the related-articles matcher reads them. */
export const relatedCandidates = (
  doc: ArticleDoc,
  summaries: ArticleSummary[],
  settings: RelatedSettings = doc,
) => ({
  current: {
    uuid: articleKey(doc),
    title: doc.metaTitle || doc.name,
    path: pagePath(doc.path) ?? '/',
    component: pageTypeKey(doc),
    productType: doc.productType ?? '',
    relatedMode: settings.relatedMode ?? undefined,
    manualRelatedArticles: (settings.manualRelatedArticles ?? []).flatMap((ref) =>
      typeof ref === 'object' ? [articleKey(ref)] : [],
    ),
    relatedCardLayout: settings.relatedCardLayout ?? undefined,
    lastUpdated: doc.lastEditorialUpdate ?? undefined,
  },
  allArticles: summaries
    .filter((summary) => pageTypeKey(summary) === pageTypeKey(doc))
    .map(toArticle),
});
