import 'server-only';

import { createStudioClient, type StudioApi } from '@adstia/sdk';
import type { User } from '@adstia/types';
import config from '@payload-config';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { env } from '@/env';

/**
 * The studio inside Payload's admin (studio-in-admin.md §4): the editor is whoever holds
 * Payload's admin cookie. Until step 4 the studio still reads and writes through the CMS's own
 * HTTP API with that token, exactly as the separate studio app did; the CMS checks it on every
 * call.
 */

/** A CMS client acting as the editor who owns `token`. */
export const cmsAs = (token: string): StudioApi =>
  createStudioClient({ baseUrl: env.CMS_PUBLIC_URL, authorization: `JWT ${token}` });

/** Payload's admin session token sent with this request, if any. */
export async function sessionToken() {
  const { cookiePrefix } = await config;
  return (await cookies()).get(`${cookiePrefix}-token`)?.value;
}

/** Payload's admin address (`/admin`). */
export const adminRoute = async () => (await config).routes.admin;

/** The signed-in editor (checked by the CMS), once per request. */
export const getEditor = cache(async (): Promise<{ user: User; cms: StudioApi } | null> => {
  const token = await sessionToken();
  if (!token) return null;
  const cms = cmsAs(token);
  const user = await cms.me().catch(() => null);
  return user ? { user, cms } : null;
});

/** The signed-in editor, or Payload's login page, then back to `next`. */
export async function requireEditor(next: string) {
  const editor = await getEditor();
  if (!editor) redirect(`${await adminRoute()}/login?redirect=${encodeURIComponent(next)}`);
  return editor;
}

/**
 * For Server Actions: the editor's CMS client, or null when signed out. Payload's admin renews
 * its own token while the editor works, so nothing is refreshed here.
 */
export async function actionEditor(): Promise<StudioApi | null> {
  const token = await sessionToken();
  return token ? cmsAs(token) : null;
}
