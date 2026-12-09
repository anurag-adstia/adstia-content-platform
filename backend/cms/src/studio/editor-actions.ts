'use server';

import type { ActivityEntry, LivePage, PageRow } from '@adstia/sdk';

import { anchorsIn, type PageAnchor } from '@/studio/lib/anchors';
import type { SaveOutcome } from '@/studio/lib/autosave';
import { actionEditor } from '@/studio/lib/cms';
import { docRefOf, nounOf, type DocRef } from '@/studio/lib/docRef';

/** Server actions of the editor's frame (studio-admin.md §6, §13). */

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/**
 * Publishes the page's latest saved draft, or takes it off the site. The editor saves pending
 * changes first (Autosave.flush), so what is published is what the editor sees.
 */
export async function setPageStatus(
  doc: DocRef,
  status: 'published' | 'draft',
): Promise<SaveOutcome> {
  const ref = docRefOf(doc);
  if (!ref || (status !== 'published' && status !== 'draft')) {
    return { kind: 'refused', message: 'Bad request.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { kind: 'signed-out' };
  try {
    const result = await cms.setPageStatus(ref, status);
    if (result.ok) {
      const { path, _status, updatedAt, publishedAt, firstPublishedAt } = result.doc;
      return { kind: 'saved', doc: { path, _status, updatedAt, publishedAt, firstPublishedAt } };
    }
    if (result.status === 401) return { kind: 'signed-out' };
    if (result.status === 423) return { kind: 'locked' };
    const message =
      result.status === 403
        ? `You may not ${status === 'published' ? 'publish' : 'unpublish'} this ${nounOf(ref)}.`
        : result.fieldErrors.length > 0
          ? `${result.fieldErrors.length} field${result.fieldErrors.length > 1 ? 's' : ''} to fix before publishing.`
          : result.message;
    return { kind: 'refused', message, fieldErrors: result.fieldErrors };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** The Info panel: the live page and who changed it last. */
export async function pageInfo(
  siteId: number,
  doc: DocRef,
): Promise<{ ok: true; live: LivePage | null; last: ActivityEntry | null } | { ok: false }> {
  const ref = docRefOf(doc);
  if (!positive(siteId) || !ref) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return { ok: false };
  try {
    const [live, activity] = await Promise.all([
      cms.livePage(ref),
      cms.activity(siteId, { page: ref, limit: 1 }),
    ]);
    return { ok: true, live, last: activity[0] ?? null };
  } catch {
    return { ok: false };
  }
}

/** The Content drawer: the site's recently changed pages, or a search of them. */
export async function drawerPages(
  siteId: number,
  search: string,
): Promise<{ ok: true; pages: PageRow[] } | { ok: false }> {
  if (!positive(siteId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return { ok: false };
  const q = String(search ?? '').trim();
  try {
    const list = await cms.content(
      siteId,
      q.length >= 2 ? { q, sort: 'updated' } : { all: true, sort: 'updated' },
    );
    return { ok: true, pages: list?.pages ?? [] };
  } catch {
    return { ok: false };
  }
}

/**
 * The section anchors of a page or author, for a link's "Section" (studio-admin.md §22);
 * empty when it cannot be read.
 */
export async function pageAnchors(doc: DocRef): Promise<PageAnchor[]> {
  const ref = docRefOf(doc);
  if (!ref || ref.collection === 'site-settings') return [];
  const cms = await actionEditor();
  if (!cms) return [];
  try {
    return anchorsIn(await cms.page(ref));
  } catch {
    return [];
  }
}
