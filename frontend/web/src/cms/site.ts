import 'server-only';

import type { Site } from '@adstia/types';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { cacheFor, CACHE_TAGS, getCms } from './client';

/** "Example.com:3000" → "example.com" */
export const hostnameOf = (host: string | null | undefined): string =>
  (host ?? '').trim().toLowerCase().replace(/:\d+$/, '');

/** Local development hosts: served over http, analytics off. */
export const isLocalHost = (hostname: string) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost');

/** The host of the current request (behind a proxy: x-forwarded-host). */
export const getRequestHost = async (): Promise<string> => {
  const list = await headers();
  return list.get('x-forwarded-host') ?? list.get('host') ?? '';
};

/** The active site serving a hostname, or null. Cached across requests. */
export const findSiteByHost = (host: string): Promise<Site | null> =>
  getCms().content.siteByDomain(hostnameOf(host), cacheFor(CACHE_TAGS.sites));

/** The site of the current request. Deduplicated per request. */
export const getSite = cache(async (): Promise<Site | null> =>
  findSiteByHost(await getRequestHost()),
);

/** The site of the current request, or a 404 for an unknown host. */
export const requireSite = async (): Promise<Site> => (await getSite()) ?? notFound();

/**
 * The site's public origin, for canonical URLs, the sitemap and JSON-LD: the primary domain
 * over https, or the request's own origin on a local development host.
 */
export const getSiteOrigin = cache(async (): Promise<string> => {
  const host = await getRequestHost();
  if (isLocalHost(hostnameOf(host))) return `http://${host}`;
  const site = await getSite();
  const primary = site?.domains?.[0]?.domain;
  return `https://${primary ?? hostnameOf(host)}`;
});
