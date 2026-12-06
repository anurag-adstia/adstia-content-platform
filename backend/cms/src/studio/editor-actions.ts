'use server';

import type { ActivityEntry, LivePage, PageRow } from '@adstia/sdk';

import type { DocumentOption } from '@/studio/actions';
import type { SaveOutcome } from '@/studio/lib/autosave';
import { actionEditor } from '@/studio/lib/cms';
import { infoOf } from '@/studio/lib/references-server';
import { getSchema } from '@/studio/lib/schema-server';
import { uploadProblem } from '@/studio/lib/uploads';

/** Server actions of the editor's frame (studio-admin.md §6, §13). */

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/**
 * Publishes the page's latest saved draft, or takes it off the site. The editor saves pending
 * changes first (Autosave.flush), so what is published is what the editor sees.
 */
export async function setPageStatus(
  pageId: number,
  status: 'published' | 'draft',
): Promise<SaveOutcome> {
  if (!positive(pageId) || (status !== 'published' && status !== 'draft')) {
    return { kind: 'refused', message: 'Bad request.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { kind: 'signed-out' };
  try {
    const result = await cms.setPageStatus(pageId, status);
    if (result.ok) {
      const { path, _status, updatedAt, publishedAt, firstPublishedAt } = result.doc;
      return { kind: 'saved', doc: { path, _status, updatedAt, publishedAt, firstPublishedAt } };
    }
    if (result.status === 401) return { kind: 'signed-out' };
    const message =
      result.status === 403
        ? `You may not ${status === 'published' ? 'publish' : 'unpublish'} this page.`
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
  pageId: number,
): Promise<{ ok: true; live: LivePage | null; last: ActivityEntry | null } | { ok: false }> {
  if (!positive(siteId) || !positive(pageId)) return { ok: false };
  const cms = await actionEditor();
  if (!cms) return { ok: false };
  try {
    const [live, activity] = await Promise.all([
      cms.livePage(pageId),
      cms.activity(siteId, { page: pageId, limit: 1 }),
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
 * Uploads a file to the page's site's media library (studio.md §8, milestone 5), with the
 * editor's own access, and returns it as a picker option so it can be chosen at once.
 */
export async function uploadMedia(
  form: FormData,
): Promise<
  { ok: true; option: DocumentOption } | { ok: false; message: string; signedOut?: boolean }
> {
  const file = form.get('file');
  const alt = String(form.get('alt') ?? '');
  const siteId = Number(form.get('siteId'));
  if (!(file instanceof File) || !positive(siteId)) return { ok: false, message: 'Bad request.' };
  const problem = uploadProblem(file, alt);
  if (problem) return { ok: false, message: problem };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: 'Your session has ended.', signedOut: true };
  try {
    const result = await cms.uploadMedia(file, file.name, { alt: alt.trim(), site: siteId });
    if (result.ok) {
      const media = (await getSchema(cms)).collections.media;
      if (!media) return { ok: false, message: 'The media library is not available.' };
      return {
        ok: true,
        option: { id: result.doc.id as number, ...infoOf(media, result.doc) },
      };
    }
    if (result.status === 401)
      return { ok: false, message: 'Your session has ended.', signedOut: true };
    if (result.status === 403)
      return { ok: false, message: 'You may not upload files to this site.' };
    return { ok: false, message: result.fieldErrors[0]?.message ?? result.message };
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.' };
  }
}
