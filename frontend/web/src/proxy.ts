import { createCmsClient, type CmsClient } from '@adstia/sdk';
import type { Redirect, Site } from '@adstia/types';
import { NextResponse, type NextRequest } from 'next/server';

import { getEnv } from '@/env';

/**
 * Runs before every page request:
 * 1. Maps the request host to a site (404 for unknown hosts).
 * 2. Applies the site's redirects (created by hand or when a published page moves).
 * 3. Passes the path to the layout (x-pathname), which needs it for the page's JSON-LD.
 *
 * Sites and redirects are memoized for CMS_CACHE_SECONDS per server instance.
 */

type Entry<T> = { value: T; expires: number };
const memo = new Map<string, Entry<unknown>>();

const remember = async <T>(key: string, load: () => Promise<T>): Promise<T> => {
  const now = Date.now();
  const hit = memo.get(key) as Entry<T> | undefined;
  if (hit && hit.expires > now) return hit.value;
  const value = await load();
  memo.set(key, { value, expires: now + getEnv().CMS_CACHE_SECONDS * 1000 });
  return value;
};

let client: CmsClient | undefined;
const cms = () => (client ??= createCmsClient({ baseUrl: getEnv().CMS_URL }));

const hostnameOf = (host: string | null) => (host ?? '').trim().toLowerCase().replace(/:\d+$/, '');

/** "/old/" → "/old" (redirect `from` values are stored without a trailing slash). */
const normalizePath = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export async function proxy(request: NextRequest) {
  const host = hostnameOf(request.headers.get('x-forwarded-host') ?? request.headers.get('host'));

  let site: Site | null;
  try {
    site = await remember(`site:${host}`, () => cms().content.siteByDomain(host));
  } catch (error) {
    console.error('[proxy] site lookup failed', error);
    return new NextResponse('Service unavailable', { status: 503 });
  }
  if (!site) return new NextResponse(`No site is configured for ${host}`, { status: 404 });

  const path = normalizePath(request.nextUrl.pathname);
  const siteId = site.id;
  const redirects = await remember(`redirects:${siteId}`, () =>
    cms().content.redirects(siteId),
  ).catch((error): Redirect[] => {
    console.error('[proxy] redirect lookup failed', error);
    return [];
  });
  const redirect = redirects.find((item) => item.from === path);
  if (redirect) {
    const target = new URL(redirect.to, request.nextUrl);
    if (redirect.to.startsWith('/')) target.search = request.nextUrl.search;
    return NextResponse.redirect(target, redirect.type === '302' ? 302 : 301);
  }

  const headers = new Headers(request.headers);
  headers.set('x-pathname', request.nextUrl.pathname);
  headers.set('x-site-id', String(siteId));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Pages only: not Next internals, API routes or files with an extension.
  matcher: ['/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
};
