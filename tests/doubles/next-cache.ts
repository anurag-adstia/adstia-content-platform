/**
 * Test double for "next/cache" (aliased in vitest.config.ts). Next's cache only exists inside
 * a running Next.js server; this one runs reads straight through and records what was cached
 * and invalidated, so tests can assert on the tags.
 */
export const cacheLog = {
  reads: [] as { key: string[]; tags: string[] }[],
  revalidated: [] as string[],
  reset() {
    this.reads.length = 0;
    this.revalidated.length = 0;
  },
};

export const unstable_cache =
  <A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string[] = [], options: { tags?: string[] } = {}) =>
  async (...args: A): Promise<R> => {
    cacheLog.reads.push({ key, tags: options.tags ?? [] });
    // Mimic the JSON round trip of the real cache, so non-serializable results fail here too.
    return JSON.parse(JSON.stringify(await fn(...args))) as R;
  };

export const revalidateTag = (tag: string) => {
  cacheLog.revalidated.push(tag);
};
