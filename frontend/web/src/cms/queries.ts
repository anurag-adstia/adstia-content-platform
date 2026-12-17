import 'server-only';

import type { ArticleSummary, PageMatch, SitemapEntry } from '@adstia/sdk';
import type { Redirect, SiteSetting } from '@adstia/types';
import { cache } from 'react';

import type { ListingSource } from '@/lib/content/listings';
import { asMedia } from '@/lib/content/media';
import { pageTypeKey } from '@/lib/content/pageType';
import { pagePath } from '@/lib/content/paths';

import { cacheFor, CACHE_TAGS, getCms } from './client';
import { requireSite } from './site';

export type { ArticleSummary, PageMatch, SitemapEntry };

/** Paths the site never serves from the CMS. */
const SYSTEM_PREFIXES = ['/.well-known/', '/api/', '/_next/'];

/** A request path as stored in the CMS ("/" or "/a/b"), or null when it cannot be a CMS page. */
export const toPagePath = (path: string): string | null => {
  const normalized = pagePath(path.startsWith('/') ? path : `/${path}`) ?? '/';
  if (SYSTEM_PREFIXES.some((prefix) => `${normalized}/`.startsWith(prefix))) return null;
  return normalized;
};

/**
 * The page or author at a URL path on the current site, or null. Deduplicated per request, so
 * the layout, metadata and page share one read; published reads are cached across requests.
 */
export const getPageByPath = cache(async (path: string): Promise<PageMatch | null> => {
  const pagePathValue = toPagePath(path);
  if (!pagePathValue) return null;
  const site = await requireSite();
  return getCms().content.pageByPath(site.id, pagePathValue, cacheFor(CACHE_TAGS.site(site.id)));
});

/** The current site's settings (navigation, organization, tracking). */
export const getSiteSettings = cache(async (): Promise<SiteSetting | null> => {
  const site = await requireSite();
  return getCms().content.siteSettings(site.id, cacheFor(CACHE_TAGS.nav(site.id)));
});

/** Published article pages of the current site (related articles and listings choose from them). */
export const getArticleSummaries = cache(async (): Promise<ArticleSummary[]> => {
  const site = await requireSite();
  return getCms().content.articles(site.id, cacheFor(CACHE_TAGS.site(site.id)));
});

/** The key an article is known by in related-article lists: its legacy id, else its CMS id. */
export const articleKey = (doc: { id: number | string; legacyId?: string | null }): string =>
  doc.legacyId || `page-${doc.id}`;

const idOf = (value: number | { id: number } | null | undefined) =>
  typeof value === 'object' && value !== null ? value.id : value;

/** Every published article with what listings filter and sort on. */
export const getListingSources = cache(async (): Promise<ListingSource[]> =>
  (await getArticleSummaries()).map((doc) => {
    const image = asMedia(doc.seoImage);
    return {
      key: articleKey(doc),
      collection: pageTypeKey(doc),
      path: pagePath(doc.path) ?? '/',
      title: doc.name,
      excerpt: null,
      imageUrl: image?.url ?? null,
      imageAlt: image?.alt || doc.name,
      // As on Storyblok: lastEditorialUpdate || published_at || first_published_at.
      lastUpdated: doc.lastEditorialUpdate ?? doc.publishedAt ?? doc.firstPublishedAt ?? null,
      firstPublishedAt: doc.firstPublishedAt ?? null,
      tags: doc.storyTags ?? [],
      authorIds: (doc.author ?? []).flatMap((author) => {
        const id = idOf(author);
        return id === undefined || id === null ? [] : [id];
      }),
    };
  }),
);

/** Published, indexable URLs of the current site. */
export const getSitemapEntries = async (): Promise<SitemapEntry[]> => {
  const site = await requireSite();
  return getCms().content.sitemap(site.id, cacheFor(CACHE_TAGS.site(site.id)));
};

/** Redirects of a site, for the proxy. */
export const getRedirects = (siteId: number): Promise<Redirect[]> =>
  getCms().content.redirects(siteId, cacheFor(CACHE_TAGS.redirects(siteId)));
