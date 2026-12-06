'use server';

import { redirect } from 'next/navigation';

import { actionEditor, clearSession, cmsAs, sessionToken } from '@/lib/cms';
import type { PreviewResult } from '@/lib/preview';
import { openPreview } from '@/lib/preview-server';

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
