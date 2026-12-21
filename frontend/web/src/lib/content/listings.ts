/**
 * Article listings: the knowledge hub, the tag archive and an author's latest posts.
 *
 * Pure selection rules, shared by the native templates (data from Payload) and tested on their
 * own. They reproduce the Storyblok queries the pages used: newest first by first publish date,
 * filtered by tag, page type and author.
 */

/** What an article card shows. */
export type ListingArticle = {
  /** Stable key: the Storyblok UUID for migrated pages, otherwise the Payload id. */
  key: string;
  path: string;
  title: string;
  excerpt?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Date shown on the card: last editorial update, else last publish, else first publish. */
  lastUpdated?: string | null;
};

/** An article with what listings filter and sort on. */
export type ListingSource = ListingArticle & {
  collection: string;
  tags: string[];
  authorIds: (number | string)[];
  firstPublishedAt?: string | null;
};

/** Tags starting with this are internal: never shown, and their articles skip author lists. */
export const EXCLUDE_TAG_PREFIX = 'exclude';

const isExcludedTag = (tag: string) => tag.toLowerCase().startsWith(EXCLUDE_TAG_PREFIX);

/** "car-insurance" → "Car Insurance" */
export const humanizeTag = (tag: string) =>
  tag.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

/** Link to a listing page, optionally filtered by tag and paged: /archive?tag=x&page=2 */
export const listingHref = (basePath: string, tag?: string, page?: number) => {
  const params = new URLSearchParams();
  if (tag) params.set('tag', tag);
  if (page && page > 1) params.set('page', String(page));
  return params.toString() ? `${basePath}?${params}` : basePath;
};

/** Tags used by at least one article, without internal ones, in alphabetical order. */
export const visibleTags = (articles: ListingSource[]): string[] =>
  [...new Set(articles.flatMap((article) => article.tags))]
    .filter((tag) => tag && !isExcludedTag(tag))
    .sort((a, b) => a.localeCompare(b));

/** Whether `path` is inside `base` (/car-insurance/types/sr22 is inside /car-insurance/types). */
export const isUnder = (path: string, base: string): boolean => {
  const root = base.replace(/\/+$/, '');
  return root !== '' && path.startsWith(`${root}/`) && path.length > root.length + 1;
};

export type ListingQuery = {
  tag?: string;
  /** Only these collections (Storyblok's component filter). */
  collections?: string[];
  /** Only articles with this author (the `author` field, not editors or reviewers). */
  authorId?: number | string;
  /** Leave out articles with an internal ("exclude…") tag. */
  skipExcluded?: boolean;
  /** Only articles whose address is inside this one (a folder's root page: /car-insurance/types). */
  under?: string;
  /** The page doing the listing, which never lists itself. */
  excludePath?: string;
  /** 1-based page number. */
  page?: number;
  perPage: number;
};

const time = (value?: string | null) => (value ? Date.parse(value) || 0 : 0);

/** The articles a listing shows, newest first publish first. */
export const selectListing = (articles: ListingSource[], query: ListingQuery): ListingArticle[] => {
  const page = Math.max(1, Math.floor(query.page ?? 1) || 1);
  return articles
    .filter(
      (article) =>
        (!query.tag || article.tags.includes(query.tag)) &&
        (!query.collections || query.collections.includes(article.collection)) &&
        (query.authorId === undefined || article.authorIds.includes(query.authorId)) &&
        (!query.skipExcluded || !article.tags.some(isExcludedTag)) &&
        (!query.under || isUnder(article.path, query.under)) &&
        article.path !== query.excludePath,
    )
    .sort((a, b) => time(b.firstPublishedAt) - time(a.firstPublishedAt))
    .slice((page - 1) * query.perPage, page * query.perPage)
    .map(({ key, path, title, excerpt, imageUrl, imageAlt, lastUpdated }): ListingArticle => ({
      key,
      path,
      title,
      excerpt,
      imageUrl,
      imageAlt,
      lastUpdated,
    }));
};

/** The page number from a ?page= search parameter (1 when missing or invalid). */
export const pageParam = (value: unknown): number => {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

/** A single string search parameter (the first, if repeated). */
export const stringParam = (value: unknown): string | undefined => {
  const text = Array.isArray(value) ? value[0] : value;
  return typeof text === 'string' && text ? text : undefined;
};
