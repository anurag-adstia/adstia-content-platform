'use server';

import { actionEditor } from '@/studio/lib/cms';
import type { LockResult, Scheduled, VersionRow } from '@/studio/lib/publishing';
import { editableTopLevel, getSchema } from '@/studio/lib/schema-server';

/**
 * Server actions of milestone 6 (studio.md §5): the page's lock, its history and scheduled
 * publishing. Each runs as the signed-in editor; Payload checks access again.
 */

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

type Failed = { ok: false; signedOut?: boolean };
const SIGNED_OUT: Failed = { ok: false, signedOut: true };

/** Opening the page: the lock, or who holds it. */
export async function openPageLock(pageId: number): Promise<LockResult | Failed> {
  if (!positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  return (await cms.openLock(pageId).catch(() => null)) ?? { ok: false };
}

/** Take over: the lock is the editor's, whoever held it. */
export async function takePageLock(pageId: number): Promise<{ ok: boolean }> {
  if (!positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  return { ok: Boolean(cms && (await cms.takeLock(pageId).catch(() => false))) };
}

/** Whether another editor holds the page now. */
export async function checkPageLock(pageId: number): Promise<LockResult | Failed> {
  if (!positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  return cms.checkLock(pageId).catch((): Failed => ({ ok: false }));
}

/** Leaving the page: the editor's lock goes. */
export async function releasePageLock(pageId: number): Promise<void> {
  if (!positive(pageId)) return;
  const cms = await actionEditor();
  await cms?.releaseLock(pageId).catch(() => undefined);
}

/** History: the page's versions, newest first. */
export async function pageVersions(
  pageId: number,
): Promise<{ ok: true; versions: VersionRow[] } | Failed> {
  if (!positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  try {
    return { ok: true, versions: await cms.versions(pageId) };
  } catch {
    return { ok: false };
  }
}

/** Restore: a version becomes the page's current draft (not published). */
export async function restorePageVersion(
  pageId: number,
  versionId: number,
): Promise<{ ok: true } | { ok: false; message: string; locked?: boolean }> {
  if (!positive(pageId) || !positive(versionId)) return { ok: false, message: 'Bad request.' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: 'Your session has ended. Sign in again.' };
  try {
    const keys = editableTopLevel(await getSchema(cms));
    const result = await cms.restoreVersion(pageId, versionId, keys);
    if (!result) return { ok: false, message: 'That version was not found.' };
    if (result.ok) return { ok: true };
    if (result.status === 423) {
      return { ok: false, message: 'Another editor has this page.', locked: true };
    }
    if (result.status === 403) return { ok: false, message: 'You may not change this page.' };
    return { ok: false, message: result.message };
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.' };
  }
}

/** The page's scheduled publish and unpublish times. */
export async function pageSchedule(
  pageId: number,
): Promise<{ ok: true; scheduled: Scheduled[] } | Failed> {
  if (!positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  try {
    return { ok: true, scheduled: await cms.upcoming(pageId) };
  } catch {
    return { ok: false };
  }
}

/** Schedules a publish or unpublish at `at` (an ISO time). */
export async function schedulePage(
  pageId: number,
  type: 'publish' | 'unpublish',
  at: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!positive(pageId) || (type !== 'publish' && type !== 'unpublish')) {
    return { ok: false, message: 'Bad request.' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: 'Your session has ended. Sign in again.' };
  try {
    return await cms.schedule(pageId, type, new Date(String(at)));
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.' };
  }
}

/** Cancels a scheduled publish or unpublish of the page. */
export async function cancelPageSchedule(pageId: number, jobId: number): Promise<{ ok: boolean }> {
  if (!positive(pageId) || !positive(jobId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return { ok: false };
  return { ok: await cms.cancelSchedule(pageId, jobId).catch(() => false) };
}
