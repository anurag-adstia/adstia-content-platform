/**
 * The CMS's Redis (REDIS_URL): one connection per server process, opened on first use. It keeps
 * AI tab attachments (studio-ai-attachments.md) and the shared read cache
 * (src/lib/sharedCache.ts), apart by key prefix (`ai:file:`, `cache:`).
 * Unset REDIS_URL: null, and both are off.
 *
 * The database is the one REDIS_URL names (`redis://host:port/1`), else 0. Hosted Redis such as
 * Upstash has database 0 only, and refuses a SELECT of any other.
 */
import { Redis } from 'ioredis';

const cache = globalThis as { __cmsRedis?: Redis };

/**
 * REDIS_URL is read as is (src/env.ts checks it at startup), so modules that unit tests load
 * without the CMS's environment can use the cache too: it is then off.
 */
export function redis(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (!cache.__cmsRedis) {
    const client = new Redis(url, { maxRetriesPerRequest: 1, connectTimeout: 3000 });
    // Each command reports its own failure; without a listener ioredis logs every connection
    // error as unhandled. One line per distinct error is enough.
    let last = '';
    client.on('error', (error: Error) => {
      if (error.message === last) return;
      last = error.message;
      console.warn(`[redis] ${error.message}`);
    });
    cache.__cmsRedis = client;
  }
  return cache.__cmsRedis;
}
