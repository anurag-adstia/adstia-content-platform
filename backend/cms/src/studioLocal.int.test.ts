import type { Payload, PayloadRequest } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { studioAs } from './studio/lib/local';
import { relock } from './studio/lib/publishing';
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

describe('milestone 6: locks, history, schedule', () => {
  let page: number;
  let editorA2: NonNullable<PayloadRequest['user']>;
  let reviewer: NonNullable<PayloadRequest['user']>;

  beforeAll(async () => {
    editorA2 = (await makeUser(payload, 'local-a2@test.dev', 'member', [
      { site: siteA, role: 'editor' },
    ]))!;
    reviewer = (await makeUser(payload, 'local-rev@test.dev', 'member', [
      { site: siteA, role: 'reviewer' },
    ]))!;
    page = (
      await payload.create({
        collection: 'pages',
        data: { site: siteA, name: 'Locked page', template: 'about', _status: 'published' },
        ...asSuper,
      })
    ).id;
  });

  it('lock a page for its first editor; a second sees who has it and cannot save', async () => {
    const a = studioAs(payload, editorA);
    const b = studioAs(payload, editorA2);
    expect(await a.openLock(page)).toEqual({ ok: true });
    const seen = await b.openLock(page);
    expect(seen).toMatchObject({ ok: false, by: { name: 'local-a@test.dev' } });
    expect(await b.saveDraft(page, { name: 'B was here' })).toMatchObject({
      ok: false,
      status: 423,
    });
    // The holder saves, and keeps the lock (Payload drops it on save; the studio takes it again).
    expect(await a.saveDraft(page, { name: 'A saved' })).toMatchObject({ ok: true });
    expect(await b.checkLock(page)).toMatchObject({ ok: false });
  });

  it('let the second editor take over: the first can then no longer save', async () => {
    const a = studioAs(payload, editorA);
    const b = studioAs(payload, editorA2);
    expect(await b.takeLock(page)).toBe(true);
    expect(await a.checkLock(page)).toMatchObject({ ok: false, by: { name: 'local-a2@test.dev' } });
    expect(await a.saveDraft(page, { name: 'A again' })).toMatchObject({ ok: false, status: 423 });
    expect(await b.saveDraft(page, { name: 'B saved' })).toMatchObject({ ok: true });
    await b.releaseLock(page);
    expect(await a.openLock(page)).toEqual({ ok: true });
  });

  it('take no lock on a page the editor cannot read, nor tell who holds it', async () => {
    await studioAs(payload, editorA).openLock(page);
    expect(await studioAs(payload, editorB).openLock(page)).toBeNull();
    expect(await studioAs(payload, editorB).takeLock(page)).toBe(false);
    expect(await studioAs(payload, editorB).checkLock(page)).toEqual({ ok: true });
  });

  it('let a reviewer see who edits the page, but take no lock and not take it over', async () => {
    const a = studioAs(payload, editorA);
    const r = studioAs(payload, reviewer);
    await a.releaseLock(page);
    // Nobody edits: the reviewer is told so, and holds nothing.
    expect(await r.openLock(page)).toEqual({ ok: true });
    expect(await a.openLock(page)).toEqual({ ok: true });
    expect(await r.openLock(page)).toMatchObject({ ok: false, by: { name: 'local-a@test.dev' } });
    expect(await r.takeLock(page)).toBe(false);
    // The editor still holds the page.
    expect(await studioAs(payload, editorA2).checkLock(page)).toMatchObject({
      ok: false,
      by: { name: 'local-a@test.dev' },
    });
  });

  it('keep a take-over that happens while the first editor saves', async () => {
    const ref = { collection: 'pages' as const, id: page };
    const b = studioAs(payload, editorA2);
    // A's save has started (Payload dropped the locks); B takes the page over; A's save ends.
    expect(await b.takeLock(page)).toBe(true);
    await relock(payload, editorA as never, ref);
    expect(await studioAs(payload, editorA).checkLock(page)).toMatchObject({
      ok: false,
      by: { name: 'local-a2@test.dev' },
    });
    await b.releaseLock(page);
    // With no lock left, the editor's save takes it again.
    await relock(payload, editorA as never, ref);
    expect(await b.checkLock(page)).toMatchObject({ ok: false, by: { name: 'local-a@test.dev' } });
    await studioAs(payload, editorA).releaseLock(page);
  });

  it('list versions and restore one as the current draft, leaving the live page alone', async () => {
    const a = studioAs(payload, editorA);
    const versions = await a.versions(page);
    expect(versions[0]).toMatchObject({ latest: true, name: 'B saved' });
    const first = versions.find((version) => version.name === 'Locked page')!;
    expect(first).toMatchObject({ status: 'published' });
    const restored = await a.restoreVersion(page, first.id, ['name']);
    expect(restored).toMatchObject({ ok: true, doc: { name: 'Locked page', _status: 'draft' } });
    expect((await a.page(page))?.name).toBe('Locked page');
    expect((await a.livePage(page))?._status).toBe('published');
    // Another page's version is not restored into this one.
    const other = (await a.versions(pageId))[0]!;
    expect(await a.restoreVersion(page, other.id, ['name'])).toBeNull();
  });

  it('schedule and cancel a publish for editors who may publish; not for others', async () => {
    const a = studioAs(payload, editorA);
    const at = new Date(Date.now() + 3_600_000);
    expect(await a.schedule(page, 'publish', at)).toEqual({ ok: true });
    const scheduled = await a.upcoming(page);
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]).toMatchObject({ type: 'publish', at: at.toISOString() });
    expect(await a.schedule(page, 'publish', new Date(Date.now() + 1000))).toMatchObject({
      ok: false,
    });
    expect(await studioAs(payload, editorB).upcoming(page)).toEqual([]);
    expect(await studioAs(payload, editorB).cancelSchedule(page, scheduled[0]!.id)).toBe(false);
    expect(await a.cancelSchedule(pageId, scheduled[0]!.id)).toBe(false);
    expect(await a.cancelSchedule(page, scheduled[0]!.id)).toBe(true);
    expect(await a.upcoming(page)).toEqual([]);
    // A reviewer reads the page but may not publish it, so may not schedule it either.
    expect(await studioAs(payload, reviewer).schedule(page, 'publish', at)).toMatchObject({
      ok: false,
      message: 'You may not publish this page.',
    });
  });
});

describe('authors (studio-editor-in-content.md §7)', () => {
  it('save, lock, publish and keep the history of an author like a page', async () => {
    const author = await payload.create({
      collection: 'authors',
      data: { site: siteA, name: 'Local Author', _status: 'published' },
      ...asSuper,
    });
    const ref = { collection: 'authors' as const, id: author.id };
    const a = studioAs(payload, editorA);
    const b = studioAs(payload, editorB);
    expect(await a.openLock(ref)).toEqual({ ok: true });
    expect(await a.saveDraft(ref, { jobTitle: 'Editor' })).toMatchObject({
      ok: true,
      doc: { id: author.id, jobTitle: 'Editor', _status: 'draft' },
    });
    expect(await a.page(ref)).toMatchObject({ name: 'Local Author', jobTitle: 'Editor' });
    expect(await a.livePage(ref)).toMatchObject({
      _status: 'published',
      path: '/authors/local-author',
    });
    expect(await a.setPageStatus(ref, 'published')).toMatchObject({ ok: true });
    expect((await a.versions(ref)).length).toBeGreaterThan(1);
    // A page with the same id is not the author: the lock is the author's only.
    expect(await a.checkLock({ collection: 'pages', id: author.id })).toEqual({ ok: true });
    // Another site's editor cannot read or change it.
    expect(await b.page(ref)).toBeNull();
    expect((await b.saveDraft(ref, { jobTitle: 'Nope' })).ok).toBe(false);
    await a.releaseLock(ref);
  });
});

describe('settings (studio-editor-in-content.md §8)', () => {
  let admin: NonNullable<PayloadRequest['user']>;

  beforeAll(async () => {
    admin = (await makeUser(payload, 'local-admin@test.dev', 'member', [
      { site: siteA, role: 'site-admin' },
    ]))!;
  });

  it('let site admins rename their site, but not change its slug', async () => {
    const cms = studioAs(payload, admin);
    expect(await cms.updateSite(siteA, { name: 'Local A renamed' })).toMatchObject({ ok: true });
    await cms.updateSite(siteA, { slug: 'taken-over' });
    expect(await cms.siteRecord(siteA)).toMatchObject({ name: 'Local A renamed', slug: 'local-a' });
    // Editors may not change the site at all.
    const edit = await studioAs(payload, editorA).updateSite(siteA, { name: 'Nope' });
    expect(edit.ok).toBe(false);
  });

  it('list the members for site admins only', async () => {
    const members = await studioAs(payload, admin).members(siteA);
    expect(members?.map((member) => [member.email, member.role])).toEqual(
      expect.arrayContaining([
        ['local-a@test.dev', 'editor'],
        ['local-admin@test.dev', 'site-admin'],
      ]),
    );
    expect(members?.some((member) => member.email === 'local-b@test.dev')).toBe(false);
    expect(await studioAs(payload, editorA).members(siteA)).toBeNull();
  });

  it('list the site’s redirects', async () => {
    await payload.create({
      collection: 'redirects',
      data: { site: siteA, from: '/old-local', to: '/new-local', type: '301' },
      ...asSuper,
    });
    const rows = await studioAs(payload, admin).redirects(siteA);
    expect(rows).toEqual(
      expect.arrayContaining([expect.objectContaining({ from: '/old-local', to: '/new-local' })]),
    );
    expect(await studioAs(payload, admin).redirects(siteB)).toEqual([]);
  });

  it('open the site settings document, made the first time, and save and publish it', async () => {
    const cms = studioAs(payload, admin);
    const id = await cms.siteSettingsId(siteA);
    expect(id).toEqual(expect.any(Number));
    expect(await cms.siteSettingsId(siteA)).toBe(id);
    const ref = { collection: 'site-settings' as const, id: id! };
    expect(await cms.openLock(ref)).toEqual({ ok: true });
    expect(await cms.saveDraft(ref, { organization: { name: 'Local Org' } })).toMatchObject({
      ok: true,
    });
    expect(await cms.setPageStatus(ref, 'published')).toMatchObject({ ok: true });
    expect(await cms.livePage(ref)).toMatchObject({ _status: 'published' });
    expect((await cms.versions(ref)).length).toBeGreaterThan(0);
    // Editors may read it but not change it (site admins only).
    expect((await studioAs(payload, editorA).saveDraft(ref, { organization: {} })).ok).toBe(false);
    await cms.releaseLock(ref);
  });
});

describe('assets', () => {
  let mediaId: number;
  beforeAll(async () => {
    // A tiny PNG on site A, created as a super-admin would.
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    );
    mediaId = (
      await payload.create({
        collection: 'media',
        data: { site: siteA, alt: 'Local logo' },
        file: { data: png, mimetype: 'image/png', name: 'local-logo.png', size: png.length },
        ...asSuper,
      })
    ).id;
  });

  // Deleting the document removes its file from backend/cms/media too.
  afterAll(() => payload.delete({ collection: 'media', id: mediaId, ...asSuper }));

  it('list a site’s files for its members only, with search and type', async () => {
    const a = studioAs(payload, editorA);
    const all = await a.assets(siteA, { q: null, type: null });
    expect(all?.assets.map((asset) => asset.id)).toContain(mediaId);
    expect((await a.assets(siteA, { q: 'local-logo', type: 'image' }))?.total).toBe(1);
    expect((await a.assets(siteA, { q: null, type: 'pdf' }))?.total).toBe(0);
    expect(await studioAs(payload, editorB).assets(siteA, { q: null, type: null })).toBeNull();
  });

  it('let members change alt text and title; not other sites’ editors', async () => {
    expect(
      await studioAs(payload, editorA).updateAsset(mediaId, { alt: 'Logo, new', title: 'T' }),
    ).toMatchObject({ ok: true, doc: { alt: 'Logo, new', title: 'T' } });
    const refused = await studioAs(payload, editorB).updateAsset(mediaId, {
      alt: 'Taken',
      title: null,
    });
    expect(refused.ok).toBe(false);
  });
});

describe('block library', () => {
  it('reads the site’s pages for members only', async () => {
    const pages = await studioAs(payload, editorA).sitePagesForBlocks(siteA);
    expect(pages?.map((page) => page.id)).toContain(pageId);
    expect(await studioAs(payload, editorB).sitePagesForBlocks(siteA)).toBeNull();
  });
});

describe('rename and the page lock', () => {
  it('keeps the lock of an editor who renames a page they have open', async () => {
    const page = (
      await payload.create({
        collection: 'pages',
        data: { site: siteA, name: 'Rename locked', template: 'about' },
        ...asSuper,
      })
    ).id;
    const a = studioAs(payload, editorA);
    expect(await a.openLock(page)).toEqual({ ok: true });
    expect(
      await a.renameDocument(
        'pages',
        page,
        { name: 'Rename locked 2', slug: 'rename-locked-2' },
        true,
      ),
    ).toMatchObject({ ok: true });
    const other = (await makeUser(payload, 'local-rename@test.dev', 'member', [
      { site: siteA, role: 'editor' },
    ]))!;
    expect(await studioAs(payload, other).checkLock(page)).toMatchObject({
      ok: false,
      by: { name: 'local-a@test.dev' },
    });
  });
});

describe('scheduled changes that failed', () => {
  it('are listed with why, and can be dismissed', async () => {
    const page = (
      await payload.create({
        collection: 'pages',
        data: { site: siteA, name: 'Failed schedule', template: 'about' },
        ...asSuper,
      })
    ).id;
    const job = await payload.create({
      collection: 'payload-jobs',
      data: {
        taskSlug: 'schedulePublish',
        input: { type: 'publish', doc: { relationTo: 'pages', value: String(page) } },
        waitUntil: new Date(Date.now() - 3_600_000).toISOString(),
        hasError: true,
        error: { message: 'Add a name or slug before publishing.' },
      } as never,
      overrideAccess: true,
    });
    const a = studioAs(payload, editorA);
    expect(await a.upcoming(page)).toEqual([
      expect.objectContaining({
        id: Number(job.id),
        type: 'publish',
        failed: 'Add a name or slug before publishing.',
      }),
    ]);
    expect(await a.cancelSchedule(page, Number(job.id))).toBe(true);
    expect(await a.upcoming(page)).toEqual([]);
  });
});
