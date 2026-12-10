import type { FieldError } from '@adstia/sdk';

import { contentTypeOf, resolveContentType } from './pageTypes';
import type { StudioCms } from './local';

/**
 * Rename in the content list (studio-admin.md §29): a page's or a folder's name and slug, with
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
 * A page's name and slug. A live page without newer changes is renamed on the site at once; a
 * page with a newer draft is renamed in that draft only, so renaming never publishes it.
 */
export async function renamePage(
  cms: StudioCms,
  siteId: number,
  id: number,
  input: RenameInput,
): Promise<RenameResult> {
  const [latest] = await cms.findDocuments('pages', {
    where: { and: [{ id: { equals: id } }, { site: { equals: siteId } }] },
    select: ['pageType', 'path', '_status'],
    limit: 1,
  });
  if (!latest) return refused('This page can no longer be found.');
  const type = await resolveContentType(cms, siteId, contentTypeOf(latest.pageType));
  if (type?.homepage || latest.path === '/') {
    return refused('The home page is always at /, so it is not renamed here.');
  }
  const live = await cms.livePage({ collection: 'pages', id });
  const isLive = live?._status === 'published';
  const changed = isLive && latest._status !== 'published';

  const result = await cms.renameDocument('pages', id, input, !isLive || changed);
  if (!result.ok) {
    return refused(
      result.status === 403
        ? 'You may not change this page.'
        : result.status === 423
          ? 'Someone is editing this page. Try again when they are done.'
          : result.message,
      result.fieldErrors,
    );
  }
  return changed
    ? {
        ok: true,
        path: result.doc.path ?? null,
        note: 'Renamed in the draft: the live page changes when it is published.',
      }
    : { ok: true, path: result.doc.path ?? null };
}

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
