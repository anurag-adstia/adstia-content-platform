/**
 * Files attached in the AI tab (docs/architecture/studio-ai-attachments.md): their text only,
 * kept in a memory-only Redis for a while after their last use, never in the database. A file
 * belongs to the user who attached it and the site it was attached on.
 */
import { randomBytes } from 'node:crypto';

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

export function attachmentStore(redis: AttachmentRedis) {
  return {
    async save(file: Omit<Attachment, 'id'>): Promise<Attachment> {
      const attachment = { ...file, id: randomBytes(16).toString('base64url') };
      await redis.set(
        keyOf(attachment.id),
        JSON.stringify(attachment),
        'EX',
        ATTACHMENT_TTL_SECONDS,
      );
      return attachment;
    },

    /** The file, if it is still kept and is this user's on this site; its time starts again. */
    async load(id: unknown, user: number, site: number): Promise<Attachment | null> {
      if (typeof id !== 'string' || !ID.test(id)) return null;
      const raw = await redis.get(keyOf(id));
      if (!raw) return null;
      let attachment: Attachment;
      try {
        attachment = JSON.parse(raw) as Attachment;
      } catch {
        return null;
      }
      if (attachment.user !== user || attachment.site !== site) return null;
      await redis.expire(keyOf(id), ATTACHMENT_TTL_SECONDS);
      return attachment;
    },

    /** Forgets the file, if it is this user's. */
    async remove(id: unknown, user: number): Promise<boolean> {
      if (typeof id !== 'string' || !ID.test(id)) return false;
      const raw = await redis.get(keyOf(id));
      if (!raw) return false;
      const owner = (JSON.parse(raw) as Partial<Attachment>).user;
      if (owner !== user) return false;
      await redis.del(keyOf(id));
      return true;
    },
  };
}

export type AttachmentStore = ReturnType<typeof attachmentStore>;
