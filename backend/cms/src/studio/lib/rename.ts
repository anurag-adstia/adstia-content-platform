import type { FieldError } from '@adstia/sdk';

import { contentTypeOf, resolveContentType } from './pageTypes';
import type { StudioCms } from './local';

/**
 * Rename in the content list (studio-admin.md §29): a page's, an author's or a folder's name and
 * slug, with
 * the editor's own access. A new slug is a new address: the hooks that run on Move do the rest
 * (a folder's pages and subfolders follow it; published pages keep their old address as a
 * redirect).
 */

export interface RenameInput {
  name: string;
  /** Empty: made from the name. */
  slug: string;
}

export type RenameResult =
  | { ok: true; path: string | null; note?: string }
  | { ok: false; message: string; fieldErrors: FieldError[] };

const refused = (message: string, fieldErrors: FieldError[] = []): RenameResult => ({
  ok: false,
  message,
  fieldErrors,
});

/**
 * A page's or an author's name and slug. A live one without newer changes is renamed on the
 * site at once; one with a newer draft is renamed in that draft only, so renaming never
 * publishes it. Either way a published address that changes leaves a redirect (redirectOnMove).
 */
async function renameVersioned(
  cms: StudioCms,
  siteId: number,
  collection: 'pages' | 'authors',
  id: number,
  input: RenameInput,
): Promise<RenameResult> {
  const noun = collection === 'pages' ? 'page' : 'author';
  const [latest] = await cms.findDocuments(collection, {
    where: { and: [{ id: { equals: id } }, { site: { equals: siteId } }] },
    select: collection === 'pages' ? ['pageType', 'path', '_status'] : ['path', '_status'],
    limit: 1,
    // The latest version: its status says whether there are unpublished changes.
    draft: true,
  });
  if (!latest) return refused(`This ${noun} can no longer be found.`);
  if (collection === 'pages') {
    const type = await resolveContentType(cms, siteId, contentTypeOf(latest.pageType));
    if (type?.homepage || latest.path === '/') {
      return refused('The home page is always at /, so it is not renamed here.');
    }
  }
  const live = await cms.livePage({ collection, id });
  const isLive = live?._status === 'published';
  const changed = isLive && latest._status !== 'published';

  const result = await cms.renameDocument(collection, id, input, !isLive || changed);
  if (!result.ok) {
    return refused(
      result.status === 403
        ? `You may not change this ${noun}.`
        : result.status === 423
          ? `Someone is editing this ${noun}. Try again when they are done.`
          : result.message,
      result.fieldErrors,
    );
  }
  return changed
    ? {
        ok: true,
        path: result.doc.path ?? null,
        note: `Renamed in the draft: the live ${noun === 'page' ? 'page' : 'profile'} changes when it is published.`,
      }
    : { ok: true, path: result.doc.path ?? null };
}

/** A page's name and slug (renameVersioned). The home page is not renamed: it is always at /. */
export const renamePage = (cms: StudioCms, siteId: number, id: number, input: RenameInput) =>
  renameVersioned(cms, siteId, 'pages', id, input);

/** An author's name and slug: the profile's address, /authors/<slug> (renameVersioned). */
export const renameAuthor = (cms: StudioCms, siteId: number, id: number, input: RenameInput) =>
  renameVersioned(cms, siteId, 'authors', id, input);

/** A folder's name and slug; what is inside it moves with it. */
export async function renameFolder(
  cms: StudioCms,
  siteId: number,
  id: number,
  input: RenameInput,
): Promise<RenameResult> {
  const [folder] = await cms.findDocuments('folders', {
    where: { and: [{ id: { equals: id } }, { site: { equals: siteId } }] },
    select: ['id'],
    limit: 1,
  });
  if (!folder) return refused('This folder can no longer be found.');
  const result = await cms.renameDocument('folders', id, input, false);
  if (!result.ok) {
    return refused(
      result.status === 403 ? 'You may not change this folder.' : result.message,
      result.fieldErrors,
    );
  }
  return { ok: true, path: result.doc.path ?? null };
}
