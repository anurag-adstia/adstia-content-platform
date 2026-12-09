/**
 * Files attached in the studio's AI tab (docs/architecture/studio-ai-attachments.md):
 *
 *   POST   /api/studio/ai-files      multipart { file, collection, id } (the open page) →
 *                                     { file: { id, name, pages, characters } }
 *   DELETE /api/studio/ai-files/:id  forgets the file
 *
 * The file's text is read here and kept in a memory-only Redis for a while; the file itself is
 * not kept anywhere, and nothing goes to the database.
 */
import type { Endpoint, Payload, PayloadRequest } from 'payload';

import { env } from '../env';
import { extractDocument } from '../lib/documentText';
import { memberSite } from '../studio/content';
import {
  ATTACHMENT_MAX_BYTES,
  attachmentType,
  summaryOf,
  type AttachmentStore,
  type AttachmentSummary,
} from '../studio/lib/ai/attachments';
import { attachments } from '../studio/lib/ai/attachments-server';

type User = NonNullable<PayloadRequest['user']>;

const NO_STORE = { 'Cache-Control': 'no-store' };

export type AttachOutcome =
  { ok: true; file: AttachmentSummary } | { ok: false; status: number; message: string };

/** Reads an uploaded file's text and keeps it for `user` on `site`. */
export async function attachFile(
  store: AttachmentStore,
  payload: Payload,
  user: User,
  form: { file: unknown; site: unknown },
): Promise<AttachOutcome> {
  const site = await memberSite(payload, user, form.site);
  if (site === null) return { ok: false, status: 404, message: 'This site cannot be found.' };
  const file = form.file;
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, status: 400, message: 'Choose a file.' };
  }
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return { ok: false, status: 413, message: 'The file is larger than 10 MB.' };
  }
  const name = (file instanceof File ? file.name : '') || 'file';
  const type = attachmentType(name, file.type);
  if (!type) return { ok: false, status: 415, message: 'Use a PDF, .txt or .md file.' };

  let extracted;
  try {
    extracted = await extractDocument(Buffer.from(await file.arrayBuffer()), type);
  } catch {
    return { ok: false, status: 422, message: 'The text of this file cannot be read.' };
  }
  if (extracted.status !== 'ready') {
    return {
      ok: false,
      status: 422,
      message: 'No text found in this file: a scanned PDF? The AI cannot use it.',
    };
  }
  const saved = await store.save({
    user: Number(user.id),
    site,
    name: name.slice(0, 200),
    pages: extracted.pages,
    characters: extracted.characters,
    chunks: extracted.chunks,
  });
  return { ok: true, file: summaryOf(saved) };
}

/** The site of the page the editor has open, read with the editor's access; null if none. */
async function siteOfDoc(
  payload: Payload,
  user: User,
  collection: unknown,
  id: unknown,
): Promise<number | null> {
  const docId = Number(id);
  if ((collection !== 'pages' && collection !== 'authors') || !Number.isSafeInteger(docId)) {
    return null;
  }
  const doc = await payload
    .findByID({ collection, id: docId, depth: 0, draft: true, user, overrideAccess: false })
    .catch(() => null);
  const site = (doc as { site?: unknown } | null)?.site;
  const siteId = typeof site === 'object' && site ? (site as { id?: unknown }).id : site;
  return typeof siteId === 'number' ? siteId : null;
}

const refuse = (status: number, message: string) =>
  Response.json({ error: message }, { status, headers: NO_STORE });

export const aiFileEndpoints: Endpoint[] = [
  {
    path: '/studio/ai-files',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return refuse(401, 'Your session has ended.');
      const store = env.STUDIO_AI ? attachments() : null;
      if (!store) return refuse(404, 'Attaching files is off.');
      let form: FormData;
      try {
        form = await (req as unknown as Request).formData();
      } catch {
        return refuse(400, 'Choose a file.');
      }
      try {
        const site = await siteOfDoc(req.payload, req.user, form.get('collection'), form.get('id'));
        const outcome = await attachFile(store, req.payload, req.user, {
          file: form.get('file'),
          site,
        });
        return outcome.ok
          ? Response.json({ file: outcome.file }, { headers: NO_STORE })
          : refuse(outcome.status, outcome.message);
      } catch (error) {
        req.payload.logger.error({ err: error, msg: 'ai-files: cannot keep the file' });
        return refuse(503, 'Files cannot be attached right now. Try again later.');
      }
    },
  },
  {
    path: '/studio/ai-files/:id',
    method: 'delete',
    handler: async (req) => {
      if (!req.user) return refuse(401, 'Your session has ended.');
      const store = attachments();
      if (!store) return Response.json({ removed: false }, { headers: NO_STORE });
      const removed = await store
        .remove(req.routeParams?.id, Number(req.user.id))
        .catch(() => false);
      return Response.json({ removed }, { headers: NO_STORE });
    },
  },
];
