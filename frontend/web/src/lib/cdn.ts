import { PREVIEW_PARAM } from '@adstia/sdk';

/**
 * CDN page caching (docs/architecture/performance.md §E). Pages are the same for every visitor
 * of a host and path, so a CDN may share them, briefly: `s-maxage` keeps a page at the edge for
 * a few seconds and `stale-while-revalidate` refreshes it in the background, so a publish shows
 * within seconds with no purge call and whichever CDN is in front. `stale-if-error` keeps the
 * last good page up while the origin is down.
 *
 * Never shared: studio previews (a draft, behind a token).
 *
 * The router's RSC requests are shared like pages, safely: Next strips their headers and `_rsc`
 * before this runs, but every one carries `_rsc=<hash of its router headers>`, so each variant
 * has its own address even at a CDN that ignores Vary, and Next answers 400 to an RSC request
 * whose hash is missing or wrong. A CDN must keep the query string in its cache key (the default).
 */

export interface EdgeCacheSettings {
  /** Seconds a page stays fresh at the edge; 0 turns CDN caching off. */
  seconds: number;
  /** Seconds after that the edge may serve it while it fetches a new one. */
  staleSeconds: number;
}

/** A day: how long the edge may serve the last good page while the origin errors. */
const STALE_IF_ERROR = 86_400;

interface PageRequest {
  method: string;
  nextUrl: Pick<URL, 'searchParams'>;
}

/** The Cache-Control a page response gets, or null to leave Next's own (private, no-store). */
export function edgeCacheControl(request: PageRequest, settings: EdgeCacheSettings): string | null {
  if (settings.seconds <= 0) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (request.nextUrl.searchParams.has(PREVIEW_PARAM)) return null;
  // Browsers always ask the origin (max-age=0); only shared caches keep the page.
  return [
    'public',
    'max-age=0',
    `s-maxage=${settings.seconds}`,
    `stale-while-revalidate=${settings.staleSeconds}`,
    `stale-if-error=${STALE_IF_ERROR}`,
  ].join(', ');
}
