'use server';

import { redirect } from 'next/navigation';

import type { SaveOutcome } from '@/lib/autosave';
import { actionEditor, clearSession, cmsAs, sessionToken } from '@/lib/cms';
import type { PreviewResult } from '@/lib/preview';
import { openPreview } from '@/lib/preview-server';
import type { ReferenceInfo, References } from '@/lib/references';
import { infoOf, lookupReferences, selectFor } from '@/lib/references-server';
import { editableTopLevel, getSchema } from '@/lib/schema-server';

/** Ends the Payload session too, so the token cannot be used again. */
export async function logout() {
  const token = await sessionToken();
  if (token)
    await cmsAs(token)
      .logout()
      .catch(() => undefined);
  await clearSession();
  redirect('/login');
}

/** A fresh preview address for a page (tokens last 30 minutes). */
export async function renewPreview(pageId: number): Promise<PreviewResult> {
  if (!Number.isSafeInteger(pageId) || pageId <= 0) return { ok: false, reason: 'not-found' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, reason: 'signed-out' };
  return openPreview(cms, pageId);
}

/**
 * Autosave (studio.md §8, milestone 3): saves changed top-level fields into the page's draft.
 * Only fields an editor may change are accepted; system fields (site, status) never are.
 */
export async function saveDraft(
  pageId: number,
  data: Record<string, unknown>,
): Promise<SaveOutcome> {
  if (!Number.isSafeInteger(pageId) || pageId <= 0 || !isPlainObject(data)) {
    return { kind: 'refused', message: 'Nothing to save.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { kind: 'signed-out' };
  try {
    const editable = editableTopLevel(await getSchema(cms));
    const refused = Object.keys(data).filter((key) => !editable.has(key));
    if (refused.length > 0) {
      return {
        kind: 'refused',
        message: `These fields cannot be changed here: ${refused.join(', ')}.`,
        fieldErrors: [],
      };
    }
    const result = await cms.saveDraft(pageId, data);
    if (result.ok) {
      // Only what the server works out itself goes back: the editor's values stay theirs.
      const { path, slug, _status, updatedAt } = result.doc;
      return { kind: 'saved', doc: { path, slug, _status, updatedAt } };
    }
    if (result.status === 401) return { kind: 'signed-out' };
    return { kind: 'refused', message: result.message, fieldErrors: result.fieldErrors };
  } catch {
    return { kind: 'unavailable' };
  }
}

export interface DocumentOption extends ReferenceInfo {
  id: string | number;
}

/**
 * Documents a relationship or upload field can point to: of a collection the schema names,
 * matching `search` on its title, the field's filter, and the page's site for site content.
 * Read with the editor's access.
 */
export async function searchDocuments(input: {
  collection: string;
  search: string;
  siteId: number | null;
  filter?: Record<string, unknown>;
}): Promise<
  { ok: true; options: DocumentOption[] } | { ok: false; reason: 'signed-out' | 'failed' }
> {
  const cms = await actionEditor();
  if (!cms) return { ok: false, reason: 'signed-out' };
  try {
    const collection = (await getSchema(cms)).collections[input.collection];
    if (!collection) return { ok: false, reason: 'failed' };
    const and: Record<string, unknown>[] = [];
    if (input.filter && isPlainObject(input.filter)) and.push(input.filter);
    if (collection.siteScoped && input.siteId) and.push({ site: { equals: input.siteId } });
    const search = input.search.trim().slice(0, 100);
    if (search) and.push({ [collection.useAsTitle]: { like: search } });
    const docs = await cms.findDocuments(collection.slug, {
      where: and.length ? { and } : undefined,
      select: selectFor(collection),
      limit: 20,
      sort: collection.upload ? '-createdAt' : collection.useAsTitle,
    });
    return {
      ok: true,
      options: docs.map((doc) => ({ id: doc.id as string | number, ...infoOf(collection, doc) })),
    };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Names and thumbnails for documents just chosen in a picker. */
export async function describeReferences(
  wanted: Record<string, (string | number)[]>,
): Promise<References> {
  const cms = await actionEditor();
  if (!cms || !isPlainObject(wanted)) return {};
  try {
    return await lookupReferences(cms, await getSchema(cms), wanted);
  } catch {
    return {};
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
