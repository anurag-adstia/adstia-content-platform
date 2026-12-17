import { createCmsClient, type CmsClient } from '@adstia/sdk';
import { PREVIEW_PARAM } from '@adstia/sdk';
import type { Redirect, Site } from '@adstia/types';
import { NextResponse, type NextRequest } from 'next/server';

import { getEnv } from '@/env';
import { edgeCacheControl } from '@/lib/cdn';
import { memoKeys, remember } from '@/lib/memo';
import { STUDIO_PREVIEW_HEADER } from '@/lib/studio/constants';

/**
 * Runs before every page request:
 * 1. Maps the request host to a site (404 for unknown hosts).
 * 2. Applies the site's redirects (created by hand or when a published page moves).
 * 3. Passes the path to the layout (x-pathname), which needs it for the page's JSON-LD.
 * 4. Lets a CDN keep public pages for a few seconds (src/lib/cdn.ts).
 *
 * Sites and redirects are kept in memory for PROXY_CACHE_SECONDS; POST /api/revalidate clears them.
 */

let client: CmsClient | undefined;
const cms = () => (client ??= createCmsClient({ baseUrl: getEnv().CMS_URL }));

const hostnameOf = (host: string | null) => (host ?? '').trim().toLowerCase().replace(/:\d+$/, '');

/** "/old/" → "/old" (redirect `from` values are stored without a trailing slash). */
const normalizePath = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export async function proxy(request: NextRequest) {
  const host = hostnameOf(request.headers.get('x-forwarded-host') ?? request.headers.get('host'));

  let site: Site | null;
  try {
    site = await remember(memoKeys.site(host), getEnv().PROXY_CACHE_SECONDS, () =>
      cms().content.siteByDomain(host),
    );
  } catch (error) {
    console.error('[proxy] site lookup failed', error);
    return new NextResponse('Service unavailable', { status: 503 });
  }
  if (!site) return new NextResponse(`No site is configured for ${host}`, { status: 404 });

  const path = normalizePath(request.nextUrl.pathname);
  const siteId = site.id;
  const redirects = await remember(memoKeys.redirects(siteId), getEnv().PROXY_CACHE_SECONDS, () =>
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
  // The layout cannot read the query: pass a studio preview token on, verified there. A header
  // of that name sent by the client is dropped first.
  headers.delete(STUDIO_PREVIEW_HEADER);
  const previewToken = request.nextUrl.searchParams.get(PREVIEW_PARAM);
  if (previewToken) headers.set(STUDIO_PREVIEW_HEADER, previewToken);
  const response = NextResponse.next({ request: { headers } });
  const env = getEnv();
  const cacheControl = edgeCacheControl(request, {
    seconds: env.CDN_CACHE_SECONDS,
    staleSeconds: env.CDN_STALE_SECONDS,
  });
  if (cacheControl) response.headers.set('Cache-Control', cacheControl);
  return response;
}

export const config = {
  // Pages only: not Next internals, API routes or files with an extension.
  matcher: ['/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
};
