import "server-only";

import { unstable_cache } from "next/cache";

/**
 * Safety net: cached reads expire after this many seconds even if no hook invalidated them,
 * e.g. after a bulk import run from the CLI, where hooks cannot reach the Next.js cache.
 */
export const CACHE_MAX_AGE_SECONDS = 60 * 60;

/**
 * Caches a CMS read across requests, tagged so the CMS hooks can invalidate it
 * (see src/payload/cacheTags.ts). The result must be JSON-serializable.
 *
 * The one place that knows the caching mechanism: moving to Next's `"use cache"` (Cache
 * Components) later means changing only this function.
 */
export const cached = <T>(key: string[], tags: string[], read: () => Promise<T>): Promise<T> =>
  unstable_cache(read, ["cms", ...key], { tags, revalidate: CACHE_MAX_AGE_SECONDS })();
