import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { contentFilters, listContent, memberSite, parseContentQuery } from './studio/content';
import { runContentAction, type ActionRequest } from './studio/contentActions';
import { makeSite, makeUser, testPayload } from '../test/helpers';

/** The studio content list and its bulk actions (studio-admin.md §12). */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let otherSite: number;
let editor: User;
let siteAdmin: User;
let outsider: User;
let superAdmin: User;
const ids = {} as Record<
  | 'guides'
  | 'cars'
  | 'empty'
  | 'ann'
  | 'root'
  | 'alpha'
  | 'beta'
  | 'gamma'
  | 'car'
  | 'literal'
  | 'other'
  | 'aboutType'
  | 'legalType',
  number
>;
const asSuper = { overrideAccess: true } as const;
const as = (user: User) => ({ user, overrideAccess: false }) as const;

const list = async (query: string) => {
  const parsed = parseContentQuery(new URLSearchParams(`site=${site}&${query}`))!;
  return listContent(payload, parsed);
};
const names = (rows: { name: string }[]) => rows.map((row) => row.name);

async function page(name: string, data: Record<string, unknown> = {}, publish = true) {
  const doc = await payload.create({
    collection: 'pages',
    data: { site, name, template: 'about', _status: publish ? 'published' : 'draft', ...data },
    ...as(editor),
  });
  return doc.id;
}

beforeAll(async () => {
  payload = await testPayload();
  superAdmin = (await makeUser(payload, 'content-super@test.dev', 'super-admin'))!;
  site = (await makeSite(payload, 'content-a')).id;
  otherSite = (await makeSite(payload, 'content-b')).id;
  editor = (await makeUser(payload, 'content-editor@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  siteAdmin = (await makeUser(payload, 'content-admin@test.dev', 'member', [
    { site, role: 'site-admin' },
  ]))!;
  outsider = (await makeUser(payload, 'content-outsider@test.dev', 'member', [
    { site: otherSite, role: 'editor' },
  ]))!;

  const folder = (name: string, parent?: number) =>
    payload
      .create({ collection: 'folders', data: { site, name, parent }, ...as(editor) })
      .then((doc) => doc.id);
  ids.guides = await folder('Guides');
  ids.cars = await folder('Cars', ids.guides);
  ids.empty = await folder('Empty');

  const author = (name: string) =>
    payload
      .create({ collection: 'authors', data: { site, name, _status: 'published' }, ...asSuper })
      .then((doc) => doc.id);
  ids.ann = await author('Ann Writer');

  // Content types are page types: a new site has the starter ones (dynamic-pages.md §7).
  const typeId = async (key: string) =>
    (
      await payload.find({
        collection: 'page-types',
        where: { and: [{ site: { equals: site } }, { key: { equals: key } }] },
        limit: 1,
        ...asSuper,
      })
    ).docs[0]!.id;
  ids.aboutType = await typeId('about');
  ids.legalType = await typeId('legal');

  ids.root = await page('Root page');
  ids.alpha = await page('Alpha', { folder: ids.guides, author: [ids.ann] });
  ids.beta = await page('Beta', { folder: ids.guides }, false);
  ids.gamma = await page('Gamma', { folder: ids.guides, template: 'legal', title: 'Terms' });
  // A newer draft: renamed. Live it is still "Gamma".
  await payload.update({
    collection: 'pages',
    id: ids.gamma,
    data: { name: 'Gamma renamed' },
    draft: true,
    ...as(editor),
  });
  ids.car = await page('Car page', { folder: ids.cars });
  ids.literal = await page('Under_score 100%', {}, false);
  ids.other = (
    await payload.create({
      collection: 'pages',
      data: { site: otherSite, name: 'Alpha elsewhere', template: 'about' },
      ...asSuper,
    })
  ).id;
});

describe('content list', () => {
  it('lists the top level: folders first, then pages', async () => {
    const result = (await list(''))!;
    expect(result).toMatchObject({ folder: null, crumbs: [], siteWide: false });
    // The Authors folder comes first: the site's authors (§7), not a folder record.
    expect(names(result.folders)).toEqual(['Authors', 'Empty', 'Guides']);
    expect(result.folders[0]).toMatchObject({ id: 0, path: '/authors', virtual: true });
    expect(names(result.pages)).toEqual(['Root page', 'Under_score 100%']);
    expect(result.totalPages).toBe(2);
  });

  it('lists a folder with the latest version of each page and its status', async () => {
    const result = (await list('folder=/guides'))!;
    expect(result.folder).toMatchObject({ id: ids.guides, name: 'Guides' });
    expect(names(result.folders)).toEqual(['Cars']);
    expect(result.pages.map((row) => [row.name, row.status, row.template])).toEqual([
      ['Alpha', 'published', String(ids.aboutType)],
      ['Beta', 'draft', String(ids.aboutType)],
      ['Gamma renamed', 'changed', String(ids.legalType)],
    ]);
    expect(result.pages[0]!.lastEditor).toEqual({
      id: editor.id,
      name: 'content-editor@test.dev',
    });
  });

  it('shows where a nested folder is, and nothing for an unknown one', async () => {
    const result = (await list('folder=/guides/cars'))!;
    expect(result.crumbs).toEqual([{ id: ids.guides, name: 'Guides', path: '/guides' }]);
    expect(names(result.pages)).toEqual(['Car page']);
    expect(await list('folder=/nowhere')).toBeNull();
  });

  it('searches the whole site by name, slug or path, drafts included', async () => {
    const byDraftName = (await list('q=renamed'))!;
    expect(byDraftName.siteWide).toBe(true);
    expect(names(byDraftName.pages)).toEqual(['Gamma renamed']);
    expect(names((await list('q=/guides/cars'))!.pages)).toEqual(['Car page']);
    expect(names((await list('q=alpha'))!.pages)).toEqual(['Alpha']); // not the other site's
    expect(names((await list('q=guid'))!.folders)).toEqual(['Cars', 'Guides']); // Cars by its path
  });

  it('matches % and _ literally', async () => {
    expect(names((await list('q=_score'))!.pages)).toEqual(['Under_score 100%']);
    expect(names((await list('q=0%25'))!.pages)).toEqual(['Under_score 100%']);
    expect((await list('q=e_s'))!.pages).toEqual([]);
  });

  it('filters by status, template, author, last editor and favourites', async () => {
    expect(names((await list('status=changed'))!.pages)).toEqual(['Gamma renamed']);
    expect(names((await list('status=draft'))!.pages)).toEqual(['Beta', 'Under_score 100%']);
    expect((await list('status=published'))!.pages).toHaveLength(3);
    expect(names((await list(`template=${ids.legalType}`))!.pages)).toEqual(['Gamma renamed']);
    expect(names((await list(`author=${ids.ann}`))!.pages)).toEqual(['Alpha']);
    expect((await list(`editor=${editor.id}`))!.totalPages).toBe(6);
    expect((await list(`editor=${siteAdmin.id}`))!.pages).toEqual([]);
    expect(names((await list(`ids=${ids.beta},${ids.root},${ids.other}`))!.pages)).toEqual([
      'Beta',
      'Root page',
    ]);
    expect((await list('ids='))!.pages).toEqual([]);
    // Filters list pages only.
    expect((await list('status=draft'))!.folders).toEqual([]);
  });

  it('lists every page of the site with all=1, and no folders', async () => {
    const all = (await list('all=1&sort=updated'))!;
    expect(all.siteWide).toBe(true);
    expect(all.folders).toEqual([]);
    expect(all.totalPages).toBe(6);
  });

  it('sorts by last update and by path', async () => {
    const updated = (await list('folder=/guides&sort=updated'))!;
    expect(updated.pages[0]!.name).toBe('Gamma renamed');
    const byPath = (await list('q=a&sort=path'))!;
    const paths = byPath.pages.map((row) => row.path ?? '');
    expect(paths).toEqual([...paths].sort());
  });

  it('pages 50 at a time and counts them all', async () => {
    const bulk = await payload.create({
      collection: 'folders',
      data: { site, name: 'Bulk' },
      ...asSuper,
    });
    for (let index = 0; index < 52; index++) {
      await payload.create({
        collection: 'pages',
        data: {
          site,
          name: `Bulk ${String(index).padStart(2, '0')}`,
          template: 'about',
          folder: bulk.id,
        },
        draft: true,
        context: { disableActivity: true, disableOutbox: true },
        ...asSuper,
      });
    }
    const first = (await list('folder=/bulk'))!;
    expect(first.pages).toHaveLength(50);
    expect(first.totalPages).toBe(52);
    const second = (await list('folder=/bulk&offset=50'))!;
    expect(names(second.pages)).toEqual(['Bulk 50', 'Bulk 51']);
  });

  it('is only for members of the site', async () => {
    expect(await memberSite(payload, editor, String(site))).toBe(site);
    expect(await memberSite(payload, outsider, String(site))).toBeNull();
    expect(await memberSite(payload, superAdmin, site)).toBe(site);
    expect(await memberSite(payload, superAdmin, 999999)).toBeNull();
  });

  it('offers the authors and last editors as filters', async () => {
    const filters = await contentFilters(payload, site);
    expect(filters.authors).toEqual([{ id: ids.ann, name: 'Ann Writer' }]);
    expect(filters.editors.map((entry) => entry.id)).toContain(editor.id);
  });
});

describe('bulk actions', () => {
  const run = (user: User, request: Partial<ActionRequest> & Pick<ActionRequest, 'action'>) =>
    runContentAction(payload, user, site, { items: [], folder: null, ...request });
  const live = (id: number) => payload.findByID({ collection: 'pages', id, depth: 0, ...asSuper });
  const latest = (id: number) =>
    payload.findByID({ collection: 'pages', id, depth: 0, draft: true, ...asSuper });

  it('moves the draft of a changed page and leaves the live page where it is', async () => {
    const id = await page('Moving changed', { folder: ids.guides });
    await payload.update({
      collection: 'pages',
      id,
      data: { name: 'Moving changed 2' },
      draft: true,
      ...as(editor),
    });
    const [result] = await run(editor, {
      action: 'move',
      items: [{ collection: 'pages', id }],
      folder: ids.cars,
    });
    expect(result).toMatchObject({ ok: true, note: expect.stringMatching(/when it is published/) });
    const now = await live(id);
    expect(now._status).toBe('published');
    expect(now.path).toBe('/guides/moving-changed');
    expect((await latest(id)).path).toBe('/guides/cars/moving-changed');
  });

  it('moves a published page without a newer draft, with a redirect', async () => {
    const id = await page('Moving live', { folder: ids.guides });
    const [result] = await run(editor, {
      action: 'move',
      items: [{ collection: 'pages', id }],
      folder: null,
    });
    expect(result).toEqual({ collection: 'pages', id, ok: true });
    const now = await live(id);
    expect(now).toMatchObject({ _status: 'published', path: '/moving-live' });
    const redirects = await payload.find({
      collection: 'redirects',
      where: { from: { equals: '/guides/moving-live' } },
      ...asSuper,
    });
    expect(redirects.totalDocs).toBe(1);
  });

  it('moves a draft page, and says when a page is already there', async () => {
    const id = await page('Moving draft', {}, false);
    const results = await run(editor, {
      action: 'move',
      items: [
        { collection: 'pages', id },
        { collection: 'pages', id: ids.alpha },
      ],
      folder: ids.guides,
    });
    expect(results).toEqual([
      { collection: 'pages', id, ok: true },
      { collection: 'pages', id: ids.alpha, ok: true, note: 'Already there.' },
    ]);
    expect((await latest(id)).path).toBe('/guides/moving-draft');
    expect((await live(id))._status).toBe('draft');
  });

  it('publishes the latest draft, and unpublishes keeping the content', async () => {
    const id = await page('Pub', {}, true);
    await payload.update({
      collection: 'pages',
      id,
      data: { name: 'Pub v2' },
      draft: true,
      ...as(editor),
    });
    const draftOnly = await page('Draft only', {}, false);
    const results = await run(editor, {
      action: 'publish',
      items: [
        { collection: 'pages', id },
        { collection: 'pages', id: draftOnly },
        { collection: 'pages', id: ids.root },
        { collection: 'folders', id: ids.guides },
      ],
    });
    expect(results.map((result) => (result.ok ? (result.note ?? 'ok') : result.message))).toEqual([
      'ok',
      'ok',
      'Already published.',
      'Folders are not published: select the pages in them.',
    ]);
    expect(await live(id)).toMatchObject({ _status: 'published', name: 'Pub v2' });
    expect((await live(draftOnly))._status).toBe('published');

    const [unpublished] = await run(editor, {
      action: 'unpublish',
      items: [{ collection: 'pages', id }],
    });
    expect(unpublished!.ok).toBe(true);
    expect(await live(id)).toMatchObject({ _status: 'draft', name: 'Pub v2' });
  });

  it('reports refusals one by one: delete rights, non-empty folders, other sites', async () => {
    const id = await page('Doomed', {}, false);
    const asEditor = await run(editor, { action: 'delete', items: [{ collection: 'pages', id }] });
    expect(asEditor[0]).toMatchObject({ ok: false, message: 'You may not delete this.' });

    const results = await run(siteAdmin, {
      action: 'delete',
      items: [
        { collection: 'pages', id },
        { collection: 'folders', id: ids.guides },
        { collection: 'folders', id: ids.empty },
        { collection: 'pages', id: ids.other },
      ],
    });
    expect(results.map((result) => result.ok)).toEqual([true, false, true, false]);
    expect(results[1]).toMatchObject({ message: expect.stringMatching(/empty|contains|pages/i) });
    expect(results[3]).toMatchObject({ message: expect.stringMatching(/not found/i) });
    await expect(live(id)).rejects.toThrow();
    expect((await live(ids.other)).id).toBe(ids.other);
  });

  it('refuses a folder inside itself, and a target folder of another site', async () => {
    const [cycle] = await run(editor, {
      action: 'move',
      items: [{ collection: 'folders', id: ids.guides }],
      folder: ids.cars,
    });
    expect(cycle).toMatchObject({ ok: false, message: 'A folder cannot be inside itself.' });

    const foreign = await payload.create({
      collection: 'folders',
      data: { site: otherSite, name: 'Foreign' },
      ...asSuper,
    });
    const [result] = await run(superAdmin, {
      action: 'move',
      items: [{ collection: 'pages', id: ids.root }],
      folder: foreign.id,
    });
    expect(result).toMatchObject({ ok: false, message: 'The target folder was not found.' });
  });
});

describe('authors in Content (studio-editor-in-content.md §7)', () => {
  it('lists the authors in the Authors folder, searchable and filtered by status', async () => {
    const draft = await payload.create({
      collection: 'authors',
      data: { site, name: 'Bea Draft' },
      draft: true,
      ...asSuper,
    });
    const all = (await list('folder=/authors'))!;
    expect(all).toMatchObject({ folder: { id: 0, name: 'Authors' }, siteWide: false, folders: [] });
    expect(all.pages.map((row) => [row.name, row.status, row.collection, row.template])).toEqual([
      ['Ann Writer', 'published', 'authors', 'author'],
      ['Bea Draft', 'draft', 'authors', 'author'],
    ]);
    // Search and status stay inside the folder.
    expect(names((await list('folder=/authors&q=bea'))!.pages)).toEqual(['Bea Draft']);
    expect(names((await list('folder=/authors&status=published'))!.pages)).toEqual(['Ann Writer']);
    await payload.delete({ collection: 'authors', id: draft.id, ...asSuper });
  });

  it('publishes, unpublishes and deletes authors, and does not move them', async () => {
    const author = await payload.create({
      collection: 'authors',
      data: { site, name: 'Cy Bulk' },
      draft: true,
      ...asSuper,
    });
    const item = { collection: 'authors' as const, id: author.id };
    const run = (action: ActionRequest['action']) =>
      runContentAction(payload, siteAdmin, site, { action, items: [item], folder: null });
    expect(await run('publish')).toEqual([{ ...item, ok: true }]);
    const live = () => payload.findByID({ collection: 'authors', id: author.id, ...asSuper });
    expect((await live())._status).toBe('published');
    expect(await run('move')).toEqual([
      { ...item, ok: false, message: 'Authors stay in the Authors folder.' },
    ]);
    expect(await run('unpublish')).toEqual([{ ...item, ok: true }]);
    expect((await live())._status).toBe('draft');
    expect(await run('delete')).toEqual([{ ...item, ok: true }]);
  });

  it('keeps /authors for the author pages: no folder may take it', async () => {
    const error = await payload
      .create({ collection: 'folders', data: { site, name: 'Authors' }, ...as(editor) })
      .then(
        () => null,
        (caught: { data?: { errors?: { message?: string }[] } }) => caught,
      );
    expect(error?.data?.errors?.[0]?.message).toBe('/authors is where author pages live.');
  });
});
