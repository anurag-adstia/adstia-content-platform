/**
 * The Redis that keeps AI tab attachments (studio-ai-attachments.md): the API's Redis
 * (REDIS_URL), in a database of their own, one connection per server process, opened on first
 * use. Unset REDIS_URL: attaching is off.
 */
import { Redis } from 'ioredis';

import { env } from '../../../env';
import { attachmentKey, attachmentStore, type AttachmentStore } from './attachments';

/** Attachments live apart from the API's queues (database 0). */
const ATTACHMENTS_DB = 1;

const cache = globalThis as { __aiFilesRedis?: Redis; __aiFilesKey?: Buffer };

export const attachmentsEnabled = (): boolean => Boolean(env.REDIS_URL);

/** The store, or null when attaching is off. */
export function attachments(): AttachmentStore | null {
  if (!env.REDIS_URL) return null;
  cache.__aiFilesRedis ??= new Redis(env.REDIS_URL, {
    db: ATTACHMENTS_DB,
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
  });
  cache.__aiFilesKey ??= attachmentKey(env.PAYLOAD_SECRET);
  return attachmentStore(cache.__aiFilesRedis, cache.__aiFilesKey);
}
