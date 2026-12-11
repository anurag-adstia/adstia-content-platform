/**
 * The CMS's Redis (REDIS_URL): one connection per server process, opened on first use, in
 * database 1 (apart from the queues in database 0). It keeps AI tab attachments
 * (studio-ai-attachments.md) and the shared read cache (src/lib/sharedCache.ts).
 * Unset REDIS_URL: null, and both are off.
 */
import { Redis } from 'ioredis';

const CMS_DB = 1;

const cache = globalThis as { __cmsRedis?: Redis };

/**
 * REDIS_URL is read as is (src/env.ts checks it at startup), so modules that unit tests load
 * without the CMS's environment can use the cache too: it is then off.
 */
export function redis(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  cache.__cmsRedis ??= new Redis(url, {
    db: CMS_DB,
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
  });
  return cache.__cmsRedis;
}
