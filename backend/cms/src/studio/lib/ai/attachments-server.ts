/**
 * The Redis that keeps AI tab attachments (studio-ai-attachments.md): the CMS's Redis
 * (REDIS_URL, src/lib/redis.ts), under `ai:file:`. Unset REDIS_URL: attaching is off.
 */
import { env } from '../../../env';
import { redis } from '../../../lib/redis';
import { attachmentKey, attachmentStore, type AttachmentStore } from './attachments';

const cache = globalThis as { __aiFilesKey?: Buffer };

export const attachmentsEnabled = (): boolean => Boolean(env.REDIS_URL);

/** The store, or null when attaching is off. */
export function attachments(): AttachmentStore | null {
  const client = redis();
  if (!client) return null;
  cache.__aiFilesKey ??= attachmentKey(env.PAYLOAD_SECRET);
  return attachmentStore(client, cache.__aiFilesKey);
}
