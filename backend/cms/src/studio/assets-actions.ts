'use server';

import { actionEditor } from '@/studio/lib/cms';
import { assetQueryOf, type AssetQuery, type AssetRow } from '@/studio/lib/assets';
import { confirmsDelete, type AssetUser } from '@/studio/lib/assetUsage';
import { SIGNED_OUT, UNREACHABLE, positiveId } from '@/studio/lib/action-result';

/** Server actions of the Assets screen (studio-admin.md §14), run as the signed-in editor. */

/** The next screen of the same view. */
export async function loadMoreAssets(
  siteId: number,
  query: AssetQuery,
  offset: number,
): Promise<{ ok: true; assets: AssetRow[] } | { ok: false; message: string }> {
  if (!positiveId(siteId) || !Number.isSafeInteger(offset) || offset < 0) {
    return { ok: false, message: 'Bad request.' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    const clean = assetQueryOf({ q: query?.q ?? undefined, type: query?.type ?? undefined });
    const result = await cms.assets(siteId, clean, offset);
    return result ? { ok: true, assets: result.assets } : { ok: false, message: 'Not found.' };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/** Saves a file's alt text and title. */
export async function saveAsset(
  id: number,
  input: { alt: string; title: string },
): Promise<{ ok: true; asset: AssetRow } | { ok: false; message: string }> {
  if (!positiveId(id)) return { ok: false, message: 'Bad request.' };
  const alt = String(input?.alt ?? '').trim();
  const title = String(input?.title ?? '').trim();
  if (!alt)
    return { ok: false, message: 'Describe the image for screen readers and search engines.' };
  if (alt.length > 300) return { ok: false, message: 'Keep the alt text under 300 characters.' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    const result = await cms.updateAsset(id, { alt, title: title || null });
    if (result.ok) return { ok: true, asset: result.doc };
    if (result.status === 403) return { ok: false, message: 'You may not change this file.' };
    return { ok: false, message: result.fieldErrors[0]?.message ?? result.message };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/** Where a file is used (studio-admin.md §14.1): every page, author, setting and saved section. */
export async function assetUsage(
  siteId: number,
  id: number,
): Promise<{ ok: true; users: AssetUser[] } | { ok: false; message: string }> {
  if (!positiveId(siteId) || !positiveId(id)) return { ok: false, message: 'Bad request.' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    const result = await cms.assetUsage(siteId, id);
    return result ? { ok: true, users: result.users } : { ok: false, message: 'Not found.' };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/**
 * Deletes a file. Where it is used is worked out again here, so a file that came into use since
 * the dialog opened is never deleted without its name typed: the answer then lists its places.
 */
export async function deleteAsset(
  siteId: number,
  id: number,
  typedName: string | null,
): Promise<{ ok: true } | { ok: false; message: string; users?: AssetUser[] }> {
  if (!positiveId(siteId) || !positiveId(id)) return { ok: false, message: 'Bad request.' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    const usage = await cms.assetUsage(siteId, id);
    if (!usage) return { ok: false, message: 'Not found.' };
    if (usage.users.length > 0 && !confirmsDelete(usage.asset.filename, typedName)) {
      return {
        ok: false,
        message: `The file is in use. Type its name, ${usage.asset.filename}, to delete it anyway.`,
        users: usage.users,
      };
    }
    const result = await cms.deleteAsset(id);
    if (result.ok) return { ok: true };
    if (result.status === 403) return { ok: false, message: 'Only site admins can delete files.' };
    return { ok: false, message: result.message };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}
