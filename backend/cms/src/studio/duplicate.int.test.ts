import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { duplicateFolder, duplicatePage } from './lib/duplicate';
import { studioAs } from './lib/local';

const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let site: number;
let editor: NonNullable<PayloadRequest['user']>;
let outsider: NonNullable<PayloadRequest['user']>;
let guides: number;
let types: number;
let pageA: number;
let home: number;

const page = (id: number) =>
  payload.findByID({ collection: 'pages', id, draft: true, depth: 0, ...asSuper });
const pathsUnder = async (prefix: string) => {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { and: [{ site: { equals: site } }, { path: { like: `${prefix}/` } }] },
    draft: true,
    depth: 0,
    limit: 100,
    ...asSuper,
  });
  return docs
    .filter((doc) => String(doc.path).startsWith(`${prefix}/`))
    .map((doc) => ({ path: doc.path, status: doc._status, name: doc.name }))
    .sort((a, b) => String(a.path).localeCompare(String(b.path)));
};

beforeAll(async () => {
  payload = await testPayload();
  await makeUser(payload, 'dup-super@test.dev', 'member');
  site = (await makeSite(payload, 'dup-site')).id;
  const other = (await makeSite(payload, 'dup-other')).id;
  editor = (await makeUser(payload, 'dup-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;
  outsider = (await makeUser(payload, 'dup-outsider@test.dev', 'member', [
    { site: other, role: 'editor' },
  ]))!;
  guides = (
    await payload.create({ collection: 'folders', data: { site, name: 'Guides' }, ...asSuper })
  ).id;
  types = (
    await payload.create({
      collection: 'folders',
      data: { site, name: 'Types', parent: guides },
      ...asSuper,
    })
  ).id;
  // A published page with an unpublished change: the copy takes the change.
  pageA = (
    await payload.create({
      collection: 'pages',
      data: {
        site,
        name: 'Alpha',
        slug: 'alpha',
        template: 'insurance',
        folder: guides,
        metaDescription: 'live text',
        legacyId: 'pages:1',
        _status: 'published',
      } as never,
      ...asSuper,
    })
  ).id;
  await payload.update({
    collection: 'pages',
    id: pageA,
    data: { metaDescription: 'draft text' } as never,
    draft: true,
    ...asSuper,
  });
  await payload.create({
    collection: 'pages',
    data: { site, name: 'Beta', slug: 'beta', template: 'insurance', folder: types } as never,
    draft: true,
    ...asSuper,
  });
  home = (
    await payload.create({
      collection: 'pages',
      data: { site, name: 'Home', template: 'home', _status: 'published' } as never,
      ...asSuper,
    })
  ).id;
});

describe('duplicating a page', () => {
  it('makes a draft of the latest version at the new address, leaving the original', async () => {
    const cms = studioAs(payload, editor);
    const result = await duplicatePage(cms, site, pageA, {
      name: 'Alpha copy',
      slug: 'alpha-copy',
      folder: types,
    });
    expect(result).toMatchObject({ ok: true, path: '/guides/types/alpha-copy' });
    if (!result.ok) return;
    const copy = await page(result.id);
    expect(copy).toMatchObject({
      name: 'Alpha copy',
      _status: 'draft',
      metaDescription: 'draft text',
      legacyId: null,
      firstPublishedAt: null,
      publishedAt: null,
    });
    // Nothing of the copy is on the site.
    const live = await payload.find({
      collection: 'pages',
      where: { id: { equals: result.id } },
      depth: 0,
      ...asSuper,
    });
    expect(live.docs[0]?._status).not.toBe('published');
    expect(await page(pageA)).toMatchObject({ name: 'Alpha', path: '/guides/alpha' });
  });

  it('refuses an address that is taken, saying so on the field', async () => {
    const result = await duplicatePage(studioAs(payload, editor), site, pageA, {
      name: 'Alpha',
      slug: 'alpha',
      folder: guides,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.length + result.message.length).toBeGreaterThan(0);
  });

  it('refuses the home page, and pages of sites the editor has no role on', async () => {
    const input = { name: 'X', slug: 'x', folder: null };
    expect(await duplicatePage(studioAs(payload, editor), site, home, input)).toMatchObject({
      ok: false,
      message: expect.stringContaining('home page'),
    });
    expect(await duplicatePage(studioAs(payload, outsider), site, pageA, input)).toMatchObject({
      ok: false,
    });
  });
});

describe('duplicating a folder', () => {
  it('copies the folder, its subfolders and their pages, as drafts', async () => {
    const before = await pathsUnder('/guides');
    const result = await duplicateFolder(studioAs(payload, editor), site, guides, {
      name: 'Guides 2',
      slug: 'guides-2',
      folder: null,
    });
    expect(result).toMatchObject({ ok: true, path: '/guides-2', failed: [] });
    if (!result.ok) return;
    expect(result.copied).toEqual({ folders: 2, pages: before.length });
    expect(await pathsUnder('/guides-2')).toEqual(
      before.map((entry) => ({
        ...entry,
        path: String(entry.path).replace(/^\/guides/, '/guides-2'),
        status: 'draft',
      })),
    );
    // The original folder still has exactly what it had.
    expect(await pathsUnder('/guides')).toEqual(before);
  });

  it('refuses to copy a folder into itself or a folder inside it', async () => {
    for (const folder of [guides, types]) {
      expect(
        await duplicateFolder(studioAs(payload, editor), site, guides, {
          name: 'Loop',
          slug: 'loop',
          folder,
        }),
      ).toMatchObject({ ok: false, fieldErrors: [{ path: 'folder' }] });
    }
  });

  it('refuses a taken address before copying anything', async () => {
    const result = await duplicateFolder(studioAs(payload, editor), site, types, {
      name: 'Guides',
      slug: 'guides',
      folder: null,
    });
    expect(result.ok).toBe(false);
    expect(await pathsUnder('/guides/types')).toHaveLength(2); // Beta and Alpha copy
  });
});
