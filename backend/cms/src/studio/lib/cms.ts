import 'server-only';

import type { User } from '@adstia/types';
import config from '@payload-config';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPayload } from 'payload';
import { cache } from 'react';

import { studioAs, type Editor, type StudioCms } from '@/studio/lib/local';

/**
 * The studio inside Payload's admin (studio-in-admin.md §4): the editor is whoever holds
 * Payload's admin cookie, checked by Payload itself (`payload.auth`, as its admin does), and
 * every read and write runs in this process as that editor (`studioAs`).
 */

export type { StudioCms };

/** Payload's admin address (`/admin`). */
export const adminRoute = async () => (await config).routes.admin;

/** The editor signed in to Payload's admin with this request, if any. */
async function signedIn(): Promise<{ user: User; cms: StudioCms } | null> {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() }).catch(() => ({ user: null }));
  if (!user || user.collection !== 'users') return null;
  return { user: user as unknown as User, cms: studioAs(payload, user as Editor) };
}

/** The signed-in editor, once per request. */
export const getEditor = cache(signedIn);

/** The signed-in editor, or Payload's login page, then back to `next`. */
export async function requireEditor(next: string) {
  const editor = await getEditor();
  if (!editor) redirect(`${await adminRoute()}/login?redirect=${encodeURIComponent(next)}`);
  return editor;
}

/**
 * For Server Actions: the editor's calls, or null when signed out. Payload's admin renews its
 * own token while the editor works, so nothing is refreshed here.
 */
export async function actionEditor(): Promise<StudioCms | null> {
  return (await signedIn())?.cms ?? null;
}
