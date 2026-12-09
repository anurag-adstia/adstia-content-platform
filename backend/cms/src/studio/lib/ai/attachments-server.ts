/**
 * The Redis that keeps AI tab attachments (studio-ai-attachments.md): one connection per
 * server process, opened on first use. Unset AI_FILES_REDIS_URL: attaching is off.
 */
import { Redis } from 'ioredis';

import { env } from '../../../env';
import { attachmentStore, type AttachmentStore } from './attachments';

const cache = globalThis as { __aiFilesRedis?: Redis };

export const attachmentsEnabled = (): boolean => Boolean(env.AI_FILES_REDIS_URL);

/** The store, or null when attaching is off. */
export function attachments(): AttachmentStore | null {
  if (!env.AI_FILES_REDIS_URL) return null;
  cache.__aiFilesRedis ??= new Redis(env.AI_FILES_REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
  });
  return attachmentStore(cache.__aiFilesRedis);
}
