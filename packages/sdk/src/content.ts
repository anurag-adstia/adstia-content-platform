import type { Author, Media, Page, Redirect, Site, SiteSetting } from '@adstia/types';

import { HttpError, type RequestInit_ } from './http.js';
import type { PreviewCollection } from './preview.js';
import { toQueryString } from './query.js';

type Request = <T>(path: string, init?: RequestInit_) => Promise<T>;

/** Payload's list response. */
export interface PaginatedDocs<T> {
  docs: T[];
  totalDocs: number;
}

/** Collections that own a URL on a site. Their paths are unique per site across both. */
export type RoutableCollection = 'pages' | 'authors';

/** A routable document and the collection it lives in. */
/** A PDF a site serves from its own domain (the File block). */
export type SiteFile = Pick<Media, 'id' | 'filename' | 'mimeType' | 'filesize' | 'url' | 'updatedAt'>;

export type PageMatch = { collection: 'pages'; doc: Page } | { collection: 'authors'; doc: Author };

/** How a read is cached by Next.js. Ignored outside Next. */
export interface CacheOptions {
  /** Read the latest draft instead of the published version. Never cached. */
  draft?: boolean;
  /** Cache tags, so a revalidate call can clear the read. */
  tags?: string[];
  /** Seconds before a cached read expires on its own. */
  revalidate?: number | false;
}

/** What an article card or listing needs from a published article page. */
export type ArticleSummary = Pick<
  Page,
  | 'id'
  | 'name'
  | 'path'
  | 'pageType'
  | 'legacyId'
  | 'productType'
  | 'seoImage'
  | 'storyTags'
  | 'author'
  | 'lastEditorialUpdate'
  | 'firstPublishedAt'
  | 'publishedAt'
>;

/** A published URL for the sitemap. */
export interface SitemapEntry {
  collection: RoutableCollection;
  path: string;
  /** A page of an article type (dynamic-pages.md §7). */
  article?: boolean;
  updatedAt: string;
}

/** Pages of a type whose pages are articles (dynamic-pages.md §7). */
const ofArticleType = { 'pageType.article': { equals: true } };

const published = { _status: { equals: 'published' } };

const cacheInit = ({ draft, tags, revalidate }: CacheOptions = {}): RequestInit_ =>
  draft ? { cache: 'no-store' } : { next: { tags, revalidate } };

/**
 * Read-only content API for the public sites. Every read is scoped to one site; published
 * content needs no credentials, drafts need a client created with a read-only API key.
 */
export function createContentApi(request: Request) {
  const find = <T>(collection: string, query: Record<string, unknown>, options?: CacheOptions) =>
    request<PaginatedDocs<T>>(`/api/${collection}?${toQueryString(query)}`, cacheInit(options));

  return {
    /** The active site serving a hostname (lowercase, no port), or null. */
    async siteByDomain(domain: string, options?: CacheOptions): Promise<Site | null> {
      const { docs } = await find<Site>(
        'sites',
        {
          where: {
            'domains.domain': { equals: domain.toLowerCase() },
            status: { equals: 'active' },
          },
          depth: 0,
          limit: 1,
        },
        options,
      );
      return docs[0] ?? null;
    },

    /** The page or author at a path on a site ("/" is the homepage), or null. */
    async pageByPath(
      siteId: number,
      path: string,
      options: CacheOptions = {},
    ): Promise<PageMatch | null> {
      const where = {
        and: [
          { site: { equals: siteId } },
          { path: { equals: path } },
          ...(options.draft ? [] : [published]),
        ],
      };
      const query = { where, depth: 2, limit: 1, draft: options.draft ? 'true' : undefined };
      const [pages, authors] = await Promise.all([
        find<Page>('pages', query, options),
        find<Author>('authors', query, options),
      ]);
      if (pages.docs[0]) return { collection: 'pages', doc: pages.docs[0] };
      if (authors.docs[0]) return { collection: 'authors', doc: authors.docs[0] };
      return null;
    },

    /**
     * The latest draft of the page a preview token names (studio preview), or null when the
     * token is not valid or the editor can no longer read the page. Never cached.
     */
    async previewPage(
      token: string,
      collection: PreviewCollection = 'pages',
    ): Promise<PageMatch | null> {
      try {
        const doc = await request<Page | Author>(
          `/api/studio/preview-page?${toQueryString({ token })}`,
          {
            cache: 'no-store',
          },
        );
        // The CMS reads the token's own document; the caller has verified which collection.
        return { collection, doc } as PageMatch;
      } catch (error) {
        if (error instanceof HttpError && [401, 403, 404].includes(error.status)) return null;
        throw error;
      }
    },

    /** The site's settings document (navigation, organization, tracking), or null. */
    async siteSettings(siteId: number, options?: CacheOptions): Promise<SiteSetting | null> {
      const { docs } = await find<SiteSetting>(
        'site-settings',
        {
          where: { site: { equals: siteId } },
          depth: 2,
          limit: 1,
          draft: options?.draft ? 'true' : undefined,
        },
        options,
      );
      return docs[0] ?? null;
    },

    /** Every published page of an article type on a site, newest first. */
    async articles(siteId: number, options?: CacheOptions): Promise<ArticleSummary[]> {
      const { docs } = await find<ArticleSummary>(
        'pages',
        {
          where: {
            and: [{ site: { equals: siteId } }, ofArticleType, published],
          },
          select: {
            name: true,
            path: true,
            pageType: true,
            legacyId: true,
            productType: true,
            seoImage: true,
            storyTags: true,
            author: true,
            lastEditorialUpdate: true,
            firstPublishedAt: true,
            publishedAt: true,
          },
          // Payload derives a media url from its filename, so the filename must be selected too.
          populate: {
            media: { url: true, filename: true, alt: true },
            authors: { name: true },
            'page-types': { key: true },
          },
          depth: 1,
          pagination: false,
          sort: '-firstPublishedAt',
        },
        options,
      );
      return docs;
    },

    /** Published, indexable URLs of a site. */
    async sitemap(siteId: number, options?: CacheOptions): Promise<SitemapEntry[]> {
      const where = {
        and: [{ site: { equals: siteId } }, published, { preventIndex: { not_equals: true } }],
      };
      const [pages, authors] = await Promise.all([
        find<Pick<Page, 'path' | 'pageType' | 'updatedAt'>>(
          'pages',
          {
            where,
            select: { path: true, pageType: true, updatedAt: true },
            populate: { 'page-types': { article: true } },
            depth: 1,
            pagination: false,
          },
          options,
        ),
        find<Pick<Author, 'path' | 'updatedAt'>>(
          'authors',
          { where, select: { path: true, updatedAt: true }, depth: 0, pagination: false },
          options,
        ),
      ]);
      const entries: SitemapEntry[] = [
        ...pages.docs.flatMap((doc) =>
          doc.path
            ? [
                {
                  collection: 'pages' as const,
                  path: doc.path,
                  article: typeof doc.pageType === 'object' && doc.pageType?.article === true,
                  updatedAt: doc.updatedAt,
                },
              ]
            : [],
        ),
        ...authors.docs.flatMap((doc) =>
          doc.path
            ? [{ collection: 'authors' as const, path: doc.path, updatedAt: doc.updatedAt }]
            : [],
        ),
      ];
      return entries.sort((a, b) => a.path.localeCompare(b.path));
    },

    /** Every redirect of a site. Small enough to load whole and match in memory. */
    async redirects(siteId: number, options?: CacheOptions): Promise<Redirect[]> {
      const { docs } = await find<Redirect>(
        'redirects',
        {
          where: { site: { equals: siteId } },
          select: { from: true, to: true, type: true },
          depth: 0,
          pagination: false,
        },
        options,
      );
      return docs;
    },

    /** A PDF of the site's media library, or null (another site's, or not a PDF). */
    async siteFile(siteId: number, id: number, options?: CacheOptions): Promise<SiteFile | null> {
      const { docs } = await find<SiteFile>(
        'media',
        {
          where: {
            and: [
              { id: { equals: id } },
              { site: { equals: siteId } },
              { mimeType: { equals: 'application/pdf' } },
            ],
          },
          select: { filename: true, mimeType: true, filesize: true, url: true, updatedAt: true },
          depth: 0,
          limit: 1,
        },
        options,
      );
      return docs[0] ?? null;
    },
  };
}

export type ContentApi = ReturnType<typeof createContentApi>;
