'use server';

import { redirect } from 'next/navigation';

import type { SaveOutcome } from '@/studio/lib/autosave';
import { actionEditor, adminRoute } from '@/studio/lib/cms';
import { docRefOf, type DocRef } from '@/studio/lib/docRef';
import { pagePathOf } from '@/studio/lib/links';
import type { PreviewResult } from '@/studio/lib/preview';
import { openPreview } from '@/studio/lib/preview-server';
import { infoOf, selectFor, type ReferenceInfo, type References } from '@/studio/lib/references';
import { lookupReferences } from '@/studio/lib/references-server';
import { editableTopLevel, getSchema } from '@/studio/lib/schema-server';
import {
  favoritesOf,
  toggleFavorite as toggleFavoriteIn,
  type Favorites,
} from '@/studio/lib/sites';
import { SIGNED_OUT, UNREACHABLE } from '@/studio/lib/action-result';

/** A page or author of a site, found by its address. */
export interface PageAtPath {
  id: number;
  path: string;
  collection: 'pages' | 'authors';
}

/**
 * The page or author at `path` on a site, for a link clicked in the preview (studio.md §4.2).
 * Pages match their latest draft's path, as the preview shows it. Read with the editor's access.
 */
export async function findPageAtPath(
  siteId: number,
  path: string,
): Promise<{ ok: true; page: PageAtPath | null } | { ok: false; reason: 'signed-out' | 'failed' }> {
  if (!Number.isSafeInteger(siteId) || typeof path !== 'string' || !path.startsWith('/')) {
    return { ok: false, reason: 'failed' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, reason: 'signed-out' };
  const wanted = pagePathOf(path.slice(0, 2048));
  try {
    for (const collection of ['pages', 'authors'] as const) {
      const [doc] = await cms.findDocuments(collection, {
        where: { and: [{ site: { equals: siteId } }, { path: { equals: wanted } }] },
        select: ['path'],
        limit: 1,
      });
      if (doc && typeof doc.id === 'number') {
        return { ok: true, page: { id: doc.id, path: wanted, collection } };
      }
    }
    return { ok: true, page: null };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Signs out through Payload's admin, which ends the session and clears its cookie. */
export async function logout() {
  redirect(`${await adminRoute()}/logout`);
}

/** A fresh preview address for a page or an author (tokens last 30 minutes). */
export async function renewPreview(doc: DocRef): Promise<PreviewResult> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false, reason: 'not-found' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, reason: 'signed-out' };
  return openPreview(cms, ref);
}

/**
 * Autosave (studio.md §8, milestone 3): saves changed top-level fields into the page's draft.
 * Only fields an editor may change are accepted; system fields (site, status) never are.
 *
 * Payload keeps one autosave version and overwrites it on every autosave, so the first save of
 * an editing session (`startsSession`) is saved as a regular draft version instead: each
 * session then keeps its own entry in History (milestone 6).
 */
export async function saveDraft(
  doc: DocRef,
  data: Record<string, unknown>,
  startsSession = false,
): Promise<SaveOutcome> {
  const ref = docRefOf(doc);
  if (!ref || !isPlainObject(data)) {
    return { kind: 'refused', message: 'Nothing to save.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { kind: 'signed-out' };
  try {
    const editable = editableTopLevel(await getSchema(cms), ref.collection);
    const refused = Object.keys(data).filter((key) => !editable.has(key));
    if (refused.length > 0) {
      return {
        kind: 'refused',
        message: `These fields cannot be changed here: ${refused.join(', ')}.`,
        fieldErrors: [],
      };
    }
    const result = await cms.saveDraft(ref, data, { autosave: startsSession !== true });
    if (result.ok) {
      // Only what the server works out itself goes back: the editor's values stay theirs.
      const { path, slug, _status, updatedAt } = result.doc;
      return { kind: 'saved', doc: { path, slug, _status, updatedAt } };
    }
    if (result.status === 401) return { kind: 'signed-out' };
    if (result.status === 423) return { kind: 'locked' };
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

/**
 * Stars or unstars a site or page (studio-admin.md §8), on the signed-in user's own record.
 * Reads the stored favourites first, so stars set in another tab are kept.
 */
export async function toggleFavorite(
  list: 'sites' | 'pages',
  id: number,
): Promise<{ ok: true; favorites: Favorites } | { ok: false }> {
  if ((list !== 'sites' && list !== 'pages') || !Number.isSafeInteger(id) || id <= 0) {
    return { ok: false };
  }
  const cms = await actionEditor();
  const user = cms && (await cms.me().catch(() => null));
  if (!cms || !user) return { ok: false };
  const favorites = toggleFavoriteIn(favoritesOf(user), list, id);
  try {
    await cms.saveFavorites(user.id, favorites);
    return { ok: true, favorites };
  } catch {
    return { ok: false };
  }
}

export type CreateSiteResult =
  | { ok: true; slug: string }
  | { ok: false; message: string; fieldErrors: { path: string; message: string }[] };

/** Adds a site (super-admins: the CMS refuses anyone else). */
export async function createSite(input: {
  name: string;
  slug: string;
  domain: string;
}): Promise<CreateSiteResult> {
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  const name = String(input.name ?? '').trim();
  const slug = String(input.slug ?? '').trim();
  const domain = String(input.domain ?? '').trim();
  try {
    const result = await cms.create<{ slug: string }>('sites', {
      name,
      slug,
      status: 'active',
      domains: domain ? [{ domain }] : [],
    });
    if (result.ok) return { ok: true, slug: result.doc.slug };
    return {
      ok: false,
      message: result.status === 403 ? 'Only super-admins can add sites.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}
