'use server';

import { redirect } from 'next/navigation';

import { actionEditor, adminRoute } from '@/studio/lib/cms';
import {
  favoritesOf,
  toggleFavorite as toggleFavoriteIn,
  type Favorites,
} from '@/studio/lib/sites';

/**
 * The studio's Server Actions inside Payload's admin (studio-in-admin.md). Step 1 has those of
 * the sites list; the editor's follow in step 2.
 */

/** Signs out through Payload's admin, which ends the session and clears its cookie. */
export async function logout() {
  redirect(`${await adminRoute()}/logout`);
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
  if (!cms)
    return { ok: false, message: 'Your session has ended. Sign in again.', fieldErrors: [] };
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
    return { ok: false, message: 'The CMS cannot be reached. Try again.', fieldErrors: [] };
  }
}
