/**
 * Files attached in the AI tab (docs/architecture/studio-ai-attachments.md): their text only,
 * kept encrypted in Redis for a while after their last use, never in the database. A file
 * belongs to the user who attached it and the site it was attached on.
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

import type { DocumentChunk } from '../../../lib/documentText';

/** How long a file is kept after it was last used. */
export const ATTACHMENT_TTL_SECONDS = 2 * 60 * 60;
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_TYPES = ['application/pdf', 'text/plain', 'text/markdown'] as const;

export interface Attachment {
  id: string;
  user: number;
  site: number;
  name: string;
  pages: number;
  characters: number;
  chunks: DocumentChunk[];
}

/** What the browser is told about an attached file. */
export type AttachmentSummary = Pick<Attachment, 'id' | 'name' | 'pages' | 'characters'>;

/** The few Redis commands used, so tests can stand in for Redis. */
export interface AttachmentRedis {
  set(key: string, value: string, mode: 'EX', seconds: number): Promise<unknown>;
  get(key: string): Promise<string | null>;
  expire(key: string, seconds: number): Promise<unknown>;
  del(key: string): Promise<unknown>;
}

const ID = /^[A-Za-z0-9_-]{22}$/;
const keyOf = (id: string) => `ai:file:${id}`;

/** The AES-256 key for attachments, derived from the server's secret (PAYLOAD_SECRET). */
export const attachmentKey = (secret: string): Buffer =>
  Buffer.from(hkdfSync('sha256', secret, '', 'studio-ai-attachments', 32));

/** AES-256-GCM; the Redis key is bound in, so a value cannot be moved to another key. */
function seal(key: Buffer, redisKey: string, text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(redisKey));
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return `v1.${Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')}`;
}

/** The text, or null when it is not ours or was changed. */
function open(key: Buffer, redisKey: string, sealed: string): string | null {
  if (!sealed.startsWith('v1.')) return null;
  const raw = Buffer.from(sealed.slice(3), 'base64');
  if (raw.length < 28) return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
    decipher.setAAD(Buffer.from(redisKey));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

export const summaryOf = ({ id, name, pages, characters }: Attachment): AttachmentSummary => ({
  id,
  name,
  pages,
  characters,
});

/** The type a file is read as: its MIME type, else its extension (.md often has none). */
export function attachmentType(
  name: string,
  type: string,
): (typeof ATTACHMENT_TYPES)[number] | null {
  if ((ATTACHMENT_TYPES as readonly string[]).includes(type)) {
    return type as (typeof ATTACHMENT_TYPES)[number];
  }
  if (/\.pdf$/i.test(name)) return 'application/pdf';
  if (/\.md$/i.test(name)) return 'text/markdown';
  if (/\.txt$/i.test(name)) return 'text/plain';
  return null;
}

export function attachmentStore(redis: AttachmentRedis, key: Buffer) {
  /** The stored file, decrypted, or null. */
  const read = async (id: string): Promise<Attachment | null> => {
    const sealed = await redis.get(keyOf(id));
    const text = sealed ? open(key, keyOf(id), sealed) : null;
    if (!text) return null;
    try {
      return JSON.parse(text) as Attachment;
    } catch {
      return null;
    }
  };

  return {
    async save(file: Omit<Attachment, 'id'>): Promise<Attachment> {
      const attachment = { ...file, id: randomBytes(16).toString('base64url') };
      await redis.set(
        keyOf(attachment.id),
        seal(key, keyOf(attachment.id), JSON.stringify(attachment)),
        'EX',
        ATTACHMENT_TTL_SECONDS,
      );
      return attachment;
    },

    /** The file, if it is still kept and is this user's on this site; its time starts again. */
    async load(id: unknown, user: number, site: number): Promise<Attachment | null> {
      if (typeof id !== 'string' || !ID.test(id)) return null;
      const attachment = await read(id);
      if (!attachment) return null;
      if (attachment.user !== user || attachment.site !== site) return null;
      await redis.expire(keyOf(id), ATTACHMENT_TTL_SECONDS);
      return attachment;
    },

    /** Forgets the file, if it is this user's. */
    async remove(id: unknown, user: number): Promise<boolean> {
      if (typeof id !== 'string' || !ID.test(id)) return false;
      const attachment = await read(id);
      if (attachment?.user !== user) return false;
      await redis.del(keyOf(id));
      return true;
    },
  };
}

export type AttachmentStore = ReturnType<typeof attachmentStore>;
