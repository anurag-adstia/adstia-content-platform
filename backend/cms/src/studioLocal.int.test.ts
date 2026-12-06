import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { studioAs } from './studio/lib/local';
import { makeSite, makeUser, testPayload } from '../test/helpers';

/**
 * The studio's calls in the CMS's own process (studio-in-admin.md §4, step 4): each runs as the
 * editor, with the access, refusals and shapes the HTTP API gave.
 */

const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let siteA: number;
let siteB: number;
let editorA: NonNullable<PayloadRequest['user']>;
let editorB: NonNullable<PayloadRequest['user']>;
let pageId: number;

beforeAll(async () => {
  payload = await testPayload();
  // The first account of a fresh database becomes a super-admin: take that slot.
  await makeUser(payload, 'local-super@test.dev', 'member');
  siteA = (await makeSite(payload, 'local-a')).id;
  siteB = (await makeSite(payload, 'local-b')).id;
  editorA = (await makeUser(payload, 'local-a@test.dev', 'member', [
    { site: siteA, role: 'editor' },
  ]))!;
  editorB = (await makeUser(payload, 'local-b@test.dev', 'member', [
    { site: siteB, role: 'editor' },
  ]))!;
  pageId = (
    await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Local page', template: 'about', _status: 'published' },
      ...asSuper,
    })
  ).id;
});

describe('studio calls in process', () => {
  it('read and save a page of the editor’s own site, as a draft', async () => {
    const cms = studioAs(payload, editorA);
    const saved = await cms.saveDraft(pageId, { name: 'Local page (draft)' });
    expect(saved).toMatchObject({ ok: true, doc: { id: pageId, name: 'Local page (draft)' } });
    expect(await cms.page(pageId)).toMatchObject({ name: 'Local page (draft)' });
    // The live page is untouched until it is published.
    expect(await cms.livePage(pageId)).toMatchObject({ id: pageId, _status: 'published' });
    const published = await payload.findByID({ collection: 'pages', id: pageId, ...asSuper });
    expect(published.name).toBe('Local page');
  });

  it('follow Payload’s access: another site’s page cannot be read or changed', async () => {
    const cms = studioAs(payload, editorB);
    expect(await cms.page(pageId)).toBeNull();
    expect(await cms.livePage(pageId)).toBeNull();
    const saved = await cms.saveDraft(pageId, { name: 'Taken over' });
    expect(saved.ok).toBe(false);
    expect(saved.ok === false && [403, 404]).toContain(saved.ok === false && saved.status);
    expect(await cms.content(siteA)).toBeNull();
    await expect(cms.contentFilters(siteA)).rejects.toThrow();
    await expect(
      cms.contentAction(siteA, 'publish', [{ collection: 'pages', id: pageId }]),
    ).rejects.toThrow();
    expect(await cms.findDocuments('pages', { where: { id: { equals: pageId } } })).toEqual([]);
  });

  it('report Payload’s field errors as results', async () => {
    const cms = studioAs(payload, editorA);
    const draft = await cms.create<{ id: number }>(
      'pages',
      { site: siteA, name: 'Unfinished', template: 'about' },
      { draft: true },
    );
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;
    // Drafts are not validated; publishing is.
    expect(await cms.saveDraft(draft.doc.id, { name: '' })).toMatchObject({ ok: true });
    const published = await cms.setPageStatus(draft.doc.id, 'published');
    expect(published.ok).toBe(false);
    if (published.ok) return;
    expect(published.status).toBe(400);
    expect(published.fieldErrors.map((error) => error.path)).toContain('name');
  });

  it('publish the latest draft and take the page off the site again', async () => {
    const cms = studioAs(payload, editorA);
    expect(await cms.setPageStatus(pageId, 'published')).toMatchObject({
      ok: true,
      doc: { _status: 'published', name: 'Local page (draft)' },
    });
    expect(await cms.setPageStatus(pageId, 'draft')).toMatchObject({
      ok: true,
      doc: { _status: 'draft' },
    });
  });

  it('list the site’s content, counts and activity for a member', async () => {
    const cms = studioAs(payload, editorA);
    const list = await cms.content(siteA, { all: true });
    expect(list?.pages.map((page) => page.id)).toContain(pageId);
    expect(await cms.siteSummary(siteA)).toMatchObject({ pages: 2 });
    expect(await cms.siteSummary(siteB)).toBeNull();
    const activity = await cms.activity(siteA, { page: pageId });
    expect(activity.length).toBeGreaterThan(0);
    expect(activity.every((entry) => entry.docId === pageId)).toBe(true);
  });

  it('show only sites the account can read, and refuse odd collection names', async () => {
    const sites = await studioAs(payload, editorA).sites();
    expect(sites.map((site) => site.id)).toContain(siteA);
    await expect(studioAs(payload, editorA).findDocuments('pages;drop', {})).rejects.toThrow(
      /Bad collection/,
    );
  });

  it('save favourites only on the editor’s own record', async () => {
    const cms = studioAs(payload, editorA);
    await cms.saveFavorites(editorA.id as number, { sites: [siteA], pages: [pageId] });
    const user = await payload.findByID({ collection: 'users', id: editorA.id, ...asSuper });
    expect(user.studioFavorites).toMatchObject({ sites: [siteA], pages: [pageId] });
    await expect(
      cms.saveFavorites(editorB.id as number, { sites: [siteA], pages: [] }),
    ).rejects.toThrow();
  });

  it('let only super-admins add sites', async () => {
    const result = await studioAs(payload, editorA).create('sites', {
      name: 'Nope',
      slug: 'local-nope',
      status: 'active',
      domains: [],
    });
    expect(result).toMatchObject({ ok: false, status: 403 });
  });
});
