/**
 * A read cache shared by every CMS instance, in Redis (src/lib/redis.ts). Only for data that
 * changes rarely and holds nothing secret, dropped by the collection's hooks on every change,
 * with a short TTL as the backstop. Redis unset, slow or failing: the data is read directly,
 * so the cache can make a page faster but never break it.
 */
import { redis } from './redis';

const PREFIX = 'cache:';
/**
 * A nearby Redis answers in a few ms. Past this, the database is read instead, so a slow or far
 * Redis costs a page at most this much.
 */
const READ_TIMEOUT_MS = 100;

const within = <T>(work: Promise<T>, ms: number): Promise<T | undefined> =>
  Promise.race([work, new Promise<undefined>((done) => setTimeout(() => done(undefined), ms))]);

/** `load()`'s result, from the cache when there; kept there for `ttlSeconds` otherwise. */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const client = redis();
  if (!client) return load();
  const hit = await within(
    client.get(PREFIX + key).catch(() => null),
    READ_TIMEOUT_MS,
  );
  if (typeof hit === 'string') {
    try {
      return JSON.parse(hit) as T;
    } catch {
      // A bad entry is replaced below.
    }
  }
  const value = await load();
  client.set(PREFIX + key, JSON.stringify(value), 'EX', ttlSeconds).catch(() => undefined);
  return value;
}

/** Drops the entries (best effort: the TTL is the backstop). */
export async function dropCached(...keys: string[]): Promise<void> {
  const client = redis();
  if (!client || !keys.length) return;
  await within(
    client.del(...keys.map((key) => PREFIX + key)).catch(() => 0),
    1000,
  );
}
