'use server';

import { actionEditor } from '@/studio/lib/cms';
import { assetQueryOf, type AssetQuery, type AssetRow } from '@/studio/lib/assets';

/** Server actions of the Assets screen (studio-admin.md §14), run as the signed-in editor. */

const SIGNED_OUT = 'Your session has ended. Sign in again.';
const UNREACHABLE = 'The CMS cannot be reached. Try again.';

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** The next screen of the same view. */
export async function loadMoreAssets(
  siteId: number,
  query: AssetQuery,
  offset: number,
): Promise<{ ok: true; assets: AssetRow[] } | { ok: false; message: string }> {
  if (!positive(siteId) || !Number.isSafeInteger(offset) || offset < 0) {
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
  if (!positive(id)) return { ok: false, message: 'Bad request.' };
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
