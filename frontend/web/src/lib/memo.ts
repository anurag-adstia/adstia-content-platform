import { CACHE_TAGS } from '@adstia/sdk';

/**
 * In-memory cache for proxy.ts (sites and redirects). Kept on globalThis so the proxy and the
 * revalidate route share it even when Next.js bundles them separately in one server process.
 */
type Entry = { value: unknown; expires: number };

const store: Map<string, Entry> = ((globalThis as Record<symbol, unknown>)[
  Symbol.for('adstia.web.memo')
] ??= new Map<string, Entry>()) as Map<string, Entry>;

export const memoKeys = {
  site: (host: string) => `site-host:${host}`,
  redirects: (siteId: number | string) => CACHE_TAGS.redirects(siteId),
};

export async function remember<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) return hit.value as T;
  const value = await load();
  store.set(key, { value, expires: now + ttlSeconds * 1000 });
  return value;
}

/** Drops what a revalidated cache tag covers: host lookups for `sites`, a site's redirects. */
export function forgetTag(tag: string): void {
  if (tag === CACHE_TAGS.sites) {
    for (const key of store.keys()) if (key.startsWith('site-host:')) store.delete(key);
  } else {
    store.delete(tag);
  }
}
