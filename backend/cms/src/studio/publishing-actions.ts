'use server';

import { actionEditor } from '@/studio/lib/cms';
import { docRefOf, nounOf, type DocRef } from '@/studio/lib/docRef';
import type { LockResult, Scheduled, VersionRow } from '@/studio/lib/publishing';
import { editableTopLevel, getSchema } from '@/studio/lib/schema-server';

/**
 * Server actions of milestone 6 (studio.md §5): the lock, history and scheduled publishing of
 * the page (or author) being edited. Each runs as the signed-in editor; Payload checks access
 * again.
 */

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

type Failed = { ok: false; signedOut?: boolean };
const SIGNED_OUT: Failed = { ok: false, signedOut: true };

/** Opening the page: the lock, or who holds it. */
export async function openPageLock(doc: DocRef): Promise<LockResult | Failed> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  return (await cms.openLock(ref).catch(() => null)) ?? { ok: false };
}

/** Take over: the lock is the editor's, whoever held it. */
export async function takePageLock(doc: DocRef): Promise<{ ok: boolean }> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false };
  const cms = await actionEditor();
  return { ok: Boolean(cms && (await cms.takeLock(ref).catch(() => false))) };
}

/** Whether another editor holds the page now. */
export async function checkPageLock(doc: DocRef): Promise<LockResult | Failed> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  return cms.checkLock(ref).catch((): Failed => ({ ok: false }));
}

/** Leaving the page: the editor's lock goes. */
export async function releasePageLock(doc: DocRef): Promise<void> {
  const ref = docRefOf(doc);
  if (!ref) return;
  const cms = await actionEditor();
  await cms?.releaseLock(ref).catch(() => undefined);
}

/** History: the page's versions, newest first. */
export async function pageVersions(
  doc: DocRef,
): Promise<{ ok: true; versions: VersionRow[] } | Failed> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  try {
    return { ok: true, versions: await cms.versions(ref) };
  } catch {
    return { ok: false };
  }
}

/** Restore: a version becomes the page's current draft (not published). */
export async function restorePageVersion(
  doc: DocRef,
  versionId: number,
): Promise<{ ok: true } | { ok: false; message: string; locked?: boolean }> {
  const ref = docRefOf(doc);
  if (!ref || !positive(versionId)) return { ok: false, message: 'Bad request.' };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: 'Your session has ended. Sign in again.' };
  try {
    const keys = editableTopLevel(await getSchema(cms), ref.collection);
    const result = await cms.restoreVersion(ref, versionId, keys);
    if (!result) return { ok: false, message: 'That version was not found.' };
    if (result.ok) return { ok: true };
    if (result.status === 423) {
      return { ok: false, message: `Another editor has this ${nounOf(ref)}.`, locked: true };
    }
    if (result.status === 403) {
      return { ok: false, message: `You may not change this ${nounOf(ref)}.` };
    }
    return { ok: false, message: result.message };
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.' };
  }
}

/** The page's scheduled publish and unpublish times. */
export async function pageSchedule(
  doc: DocRef,
): Promise<{ ok: true; scheduled: Scheduled[] } | Failed> {
  const ref = docRefOf(doc);
  if (!ref) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return SIGNED_OUT;
  try {
    return { ok: true, scheduled: await cms.upcoming(ref) };
  } catch {
    return { ok: false };
  }
}

/** Schedules a publish or unpublish at `at` (an ISO time). */
export async function schedulePage(
  doc: DocRef,
  type: 'publish' | 'unpublish',
  at: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const ref = docRefOf(doc);
  if (!ref || (type !== 'publish' && type !== 'unpublish')) {
    return { ok: false, message: 'Bad request.' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: 'Your session has ended. Sign in again.' };
  try {
    return await cms.schedule(ref, type, new Date(String(at)));
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.' };
  }
}

/** Cancels a scheduled publish or unpublish of the page. */
export async function cancelPageSchedule(doc: DocRef, jobId: number): Promise<{ ok: boolean }> {
  const ref = docRefOf(doc);
  if (!ref || !positive(jobId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return { ok: false };
  return { ok: await cms.cancelSchedule(ref, jobId).catch(() => false) };
}
