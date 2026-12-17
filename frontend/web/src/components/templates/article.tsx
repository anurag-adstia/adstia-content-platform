import { isContentBlockSlug } from '@adstia/blocks';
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

/** An anchor as the website writes it into an id: trimmed, no leading "#" (as in the studio). */
export const cleanAnchor = (value: unknown): string =>
  typeof value === 'string' ? value.trim().replace(/^#+/, '').trim() : '';

/**
 * A year, with the month before it if any ("March 2026"): what {{year}} and {{fullMonth}} put
 * in a heading. Left out of a made anchor so it stays the same when the year changes.
 */
const DATE_IN_HEADING =
  /\b(?:(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+)?(?:19|20)\d{2}\b/gi;

/**
 * "What it's for?" → "what-its-for" (the CMS's slug rules, lib/paths.ts), without years:
 * "Best plans for 2026" → "best-plans-for".
 */
const anchorSlug = (text: string): string =>
  text
    .replace(DATE_IN_HEADING, ' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Ids the site's own layout uses, never given to a section. */
const LAYOUT_IDS = ['main-content', 'zipCode', 'root'];

type Data = Record<string, unknown>;
const isData = (value: unknown): value is Data =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** The title a table of contents lists a block by: a marked content section's first h2. */
const tocTitle = (block: unknown): string =>
  isData(block) && block.blockType === 'contentSection' && block.includeTableContent
    ? (richTextHeading(block.content) ?? '')
    : '';

/** Section → anchor, by block object. */
export type TocAnchors = ReadonlyMap<object, string>;

const anchorsCache = new WeakMap<object, TocAnchors>();

/**
 * The anchor of every section a table of contents lists on a page (marked, with an h2), keyed
 * by its block object: its own anchor; when it has none, one made from its h2; when an earlier
 * listed section has the same anchor already, that anchor with "-2", "-3"… (a repeated id would
 * send the second link to the first section). Made anchors are unique among every anchor on the
 * page. An anchor an editor typed is kept, but for such a repeat. An unlisted section of a group
 * with a listed section's anchor (a continuation block given the same anchor) maps to "": it
 * renders with no id, so the link reaches the heading. A typed anchor another block of the page
 * has (in Style, a Quick Facts box, a section embedded in text) or the layout uses is given
 * "-2" too: the link reaches the section, not that block. `page` is what the page renders (its
 * body, or the old template's sections); populated documents in it are not entered. A body's
 * own content blocks (contentRuns) are listed as a group's are.
 */
export function tocAnchors(page: unknown): TocAnchors {
  if (page && typeof page === 'object') {
    const cached = anchorsCache.get(page);
    if (cached) return cached;
  }
  const taken = new Set(LAYOUT_IDS);
  const listed: { block: object; own: string; title: string }[] = [];
  const unlisted: { block: object; own: string }[] = [];
  // Anchors of blocks other than the groups' content sections, and the layout's ids.
  const groupSections = new Set<object>();
  const elsewhere = new Set(LAYOUT_IDS);
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    // Documents have numeric ids (blocks and rows string ones): a populated document is not this
    // page's content.
    if (!isData(node) || typeof node.id === 'number') return;
    if (typeof node.blockType === 'string') {
      const own = cleanAnchor(node.anchor);
      if (own) taken.add(own);
      if (own && !groupSections.has(node)) elsewhere.add(own);
      const styled = cleanAnchor(isData(node.style) ? node.style.anchor : null);
      if (styled) {
        taken.add(styled);
        elsewhere.add(styled);
      }
    }
    if (Array.isArray(node.contentSection)) node.contentSection.forEach(section);
    Object.values(node).forEach(visit);
  };
  /** A block a table of contents may list: a group's, or one in the page's body itself. */
  const section = (block: unknown): void => {
    if (!isData(block)) return;
    if (block.blockType === 'contentSection') groupSections.add(block);
    const title = tocTitle(block);
    const own = cleanAnchor(block.anchor);
    if (title) listed.push({ block, own, title });
    else if (own && block.blockType === 'contentSection') unlisted.push({ block, own });
  };
  // A page's body (an array of blocks) holds content sections of its own (contentRuns), listed
  // in the order the page shows them among the groups'.
  if (Array.isArray(page)) {
    for (const block of page) {
      if (isData(block) && isContentBlockSlug(block.blockType)) section(block);
      visit(block);
    }
  } else visit(page);

  const unique = (base: string): string => {
    let anchor = base;
    for (let n = 2; taken.has(anchor); n++) anchor = `${base}-${n}`;
    taken.add(anchor);
    return anchor;
  };
  const listedAnchors = new Set<string>();
  const anchors = new Map<object, string>();
  for (const { block, own, title } of listed) {
    const anchor =
      own && !listedAnchors.has(own) && !elsewhere.has(own)
        ? own
        : unique(own || anchorSlug(title) || 'section');
    listedAnchors.add(anchor);
    anchors.set(block, anchor);
  }
  for (const { block, own } of unlisted) if (listedAnchors.has(own)) anchors.set(block, '');
  if (page && typeof page === 'object') anchorsCache.set(page, anchors);
  return anchors;
}

/**
 * The anchors for some content groups: those of the page they are on when `page` holds them
 * all, else worked out from the groups alone (a page that does not hold them: a nested render).
 */
export function groupAnchors(groups: readonly ContentGroup[], page: unknown): TocAnchors {
  const listedIn = (anchors: TocAnchors) =>
    groups.every((group) =>
      (group.contentSection ?? []).every((block) => !tocTitle(block) || anchors.has(block)),
    );
  if (page !== undefined) {
    const anchors = tocAnchors(page);
    if (listedIn(anchors)) return anchors;
  }
  return tocAnchors(groups);
}

/**
 * Table of contents of one content group: its sections marked for it, titled by their h2, linked
 * by the anchor `anchors` gives them (tocAnchors), else their own.
 */
export const tocItems = (
  group: Pick<ContentGroup, 'contentSection'>,
  anchors?: TocAnchors,
): TocItem[] =>
  (group.contentSection ?? []).flatMap((block) => {
    const title = tocTitle(block);
    const anchor = anchors?.get(block) ?? cleanAnchor('anchor' in block ? block.anchor : null);
    return title && anchor ? [{ anchor, title }] : [];
  });

type BodyBlock = NonNullable<Page['body']>[number];
type ContentBlock = NonNullable<ContentGroup['contentSection']>[number];

/** A page body's blocks, with each run of content blocks next to each other taken together. */
export type BodyPart = { run: ContentBlock[] } | { block: BodyBlock };

const isContentBlock = (block: BodyBlock): block is ContentBlock =>
  isContentBlockSlug(block.blockType);

/**
 * A body's blocks in the order they show, content blocks (Content Section, Carrier Cards,
 * Sources) next to each other gathered into one run: the page shows a run in the article
 * layout, with its table of contents and related articles, as a group of an Article body.
 */
export function contentRuns(blocks: readonly BodyBlock[] | null | undefined): BodyPart[] {
  const parts: BodyPart[] = [];
  for (const block of blocks ?? []) {
    const last = parts.at(-1);
    if (!isContentBlock(block)) parts.push({ block });
    else if (last && 'run' in last) last.run.push(block);
    else parts.push({ run: [block] });
  }
  return parts;
}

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
