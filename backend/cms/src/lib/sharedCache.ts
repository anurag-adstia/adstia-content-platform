/**
 * A read cache shared by every CMS instance, in Redis (src/lib/redis.ts). Only for data that
 * changes rarely and holds nothing secret, dropped by the collection's hooks on every change,
 * with a short TTL as the backstop. Redis unset, slow or failing: the data is read directly,
 * so the cache can make a page faster but never break it.
 */
import { redis } from './redis';

const PREFIX = 'cache:';
/** Longer than a nearby Redis takes; shorter than the database read it saves. */
const READ_TIMEOUT_MS = 300;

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

/**
 * Drops the entries now, and again a moment later: a read that started before the change was
 * committed may have put the old value back in between.
 */
export async function dropCached(...keys: string[]): Promise<void> {
  const client = redis();
  if (!client || !keys.length) return;
  const drop = () => client.del(...keys.map((key) => PREFIX + key)).catch(() => 0);
  await within(drop(), READ_TIMEOUT_MS);
  setTimeout(() => void drop(), 2000).unref?.();
}
