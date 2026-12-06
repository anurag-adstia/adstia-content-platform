import 'server-only';

import { createStudioClient, type StudioApi, type StudioSession } from '@adstia/sdk';
import type { User } from '@adstia/types';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { getEnv } from '@/env';
import { SESSION_COOKIE, sessionCookieOptions, tokenState } from '@/lib/session-token';

/** A CMS client acting as the editor who owns `token` (or anonymous, for login). */
export const cmsAs = (token?: string): StudioApi =>
  createStudioClient({
    baseUrl: getEnv().CMS_URL,
    authorization: token ? `JWT ${token}` : undefined,
  });

/** The session token sent with this request, if any. */
export const sessionToken = async () => (await cookies()).get(SESSION_COOKIE)?.value;

/**
 * Stores a session. Only in a Server Action or Route Handler: cookies cannot be set while a page
 * renders.
 */
export async function storeSession(session: Pick<StudioSession, 'token' | 'exp'>) {
  (await cookies()).set(
    SESSION_COOKIE,
    session.token,
    sessionCookieOptions(session.exp, getEnv().NODE_ENV === 'production'),
  );
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in editor (checked by the CMS), once per request. */
export const getEditor = cache(async (): Promise<{ user: User; cms: StudioApi } | null> => {
  const token = await sessionToken();
  if (!token) return null;
  const cms = cmsAs(token);
  const user = await cms.me();
  return user ? { user, cms } : null;
});

/** The signed-in editor, or a redirect to the login page. */
export async function requireEditor(next: string) {
  const editor = await getEditor();
  if (!editor) redirect(`/login?next=${encodeURIComponent(next)}`);
  return editor;
}

/**
 * For Server Actions: the editor's CMS client, after refreshing a token close to expiry, so an
 * editor who stays on one page (the preview renews itself) keeps their session. Null when signed
 * out.
 */
export async function actionEditor(): Promise<StudioApi | null> {
  const token = await sessionToken();
  const state = tokenState(token);
  if (state === 'missing' || state === 'expired') return null;
  if (state === 'refresh') {
    const refreshed = await cmsAs(token).refresh();
    if (!refreshed) return null;
    await storeSession(refreshed);
    return cmsAs(refreshed.token);
  }
  return cmsAs(token);
}
