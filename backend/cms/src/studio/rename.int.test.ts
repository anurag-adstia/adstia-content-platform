import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { studioAs } from './lib/local';
import { renameAuthor, renameFolder, renamePage } from './lib/rename';

const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let site: number;
let editor: NonNullable<PayloadRequest['user']>;
let outsider: NonNullable<PayloadRequest['user']>;
let guides: number;
let live: number;
let changed: number;
let draft: number;
let home: number;

const latest = (id: number) =>
  payload.findByID({ collection: 'pages', id, draft: true, depth: 0, ...asSuper });
const onSite = (id: number) => payload.findByID({ collection: 'pages', id, depth: 0, ...asSuper });
const redirectFrom = async (from: string) => {
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { and: [{ site: { equals: site } }, { from: { equals: from } }] },
    depth: 0,
    ...asSuper,
  });
  return docs[0] as { to?: string } | undefined;
};
const newPage = async (name: string, slug: string, published: boolean) =>
  (
    await payload.create({
      collection: 'pages',
      data: {
        site,
        name,
        slug,
        template: 'insurance',
        folder: guides,
        ...(published ? { _status: 'published' } : {}),
      } as never,
      draft: !published,
      ...asSuper,
    })
  ).id;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'ren-site')).id;
  const other = (await makeSite(payload, 'ren-other')).id;
  editor = (await makeUser(payload, 'ren-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;
  outsider = (await makeUser(payload, 'ren-outsider@test.dev', 'member', [
    { site: other, role: 'editor' },
  ]))!;
  guides = (
    await payload.create({ collection: 'folders', data: { site, name: 'Guides' }, ...asSuper })
  ).id;
  live = await newPage('Alpha', 'alpha', true);
  changed = await newPage('Beta', 'beta', true);
  await payload.update({
    collection: 'pages',
    id: changed,
    data: { metaDescription: 'unpublished change' } as never,
    draft: true,
    ...asSuper,
  });
  draft = await newPage('Gamma', 'gamma', false);
  home = (
    await payload.create({
      collection: 'pages',
      data: { site, name: 'Home', template: 'home', _status: 'published' } as never,
      ...asSuper,
    })
  ).id;
});

describe('renaming a page', () => {
  it('renames a live page on the site, leaving a redirect from its old address', async () => {
    const result = await renamePage(studioAs(payload, editor), site, live, {
      name: 'Alpha renamed',
      slug: 'alpha-2',
    });
    expect(result).toEqual({ ok: true, path: '/guides/alpha-2' });
    expect(await onSite(live)).toMatchObject({
      name: 'Alpha renamed',
      path: '/guides/alpha-2',
      _status: 'published',
    });
    expect(await redirectFrom('/guides/alpha')).toMatchObject({ to: '/guides/alpha-2' });
  });

  it('changes only the name when the slug is the same', async () => {
    const result = await renamePage(studioAs(payload, editor), site, live, {
      name: 'Alpha again',
      slug: 'alpha-2',
    });
    expect(result).toEqual({ ok: true, path: '/guides/alpha-2' });
    expect(await onSite(live)).toMatchObject({ name: 'Alpha again', _status: 'published' });
  });

  it('renames a page with unpublished changes in its draft only', async () => {
    const result = await renamePage(studioAs(payload, editor), site, changed, {
      name: 'Beta renamed',
      slug: 'beta-2',
    });
    expect(result).toMatchObject({ ok: true, path: '/guides/beta-2', note: expect.any(String) });
    expect(await latest(changed)).toMatchObject({
      name: 'Beta renamed',
      path: '/guides/beta-2',
      metaDescription: 'unpublished change',
      _status: 'draft',
    });
    // The site still shows the old name and address, and the change stays unpublished.
    expect(await onSite(changed)).toMatchObject({ name: 'Beta', path: '/guides/beta' });
  });

  it('renames a draft, and makes the slug from the name when it is empty', async () => {
    const result = await renamePage(studioAs(payload, editor), site, draft, {
      name: 'Gamma Ray',
      slug: '',
    });
    expect(result).toEqual({ ok: true, path: '/guides/gamma-ray' });
    expect(await latest(draft)).toMatchObject({ name: 'Gamma Ray', _status: 'draft' });
  });

  it('refuses an address that is taken, on the slug field', async () => {
    const result = await renamePage(studioAs(payload, editor), site, draft, {
      name: 'Gamma',
      slug: 'alpha-2',
    });
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: [expect.objectContaining({ path: 'slug' })],
    });
  });

  it('refuses the home page, and pages of sites the editor has no role on', async () => {
    const input = { name: 'X', slug: 'x' };
    expect(await renamePage(studioAs(payload, editor), site, home, input)).toMatchObject({
      ok: false,
      message: expect.stringContaining('home page'),
    });
    expect(await renamePage(studioAs(payload, outsider), site, draft, input)).toMatchObject({
      ok: false,
    });
  });
});

describe('renaming a folder', () => {
  it('moves what is inside to the new address, with redirects for published pages', async () => {
    const result = await renameFolder(studioAs(payload, editor), site, guides, {
      name: 'Buying guides',
      slug: 'buying-guides',
    });
    expect(result).toEqual({ ok: true, path: '/buying-guides' });
    expect(await onSite(live)).toMatchObject({ path: '/buying-guides/alpha-2' });
    expect(await latest(draft)).toMatchObject({ path: '/buying-guides/gamma-ray' });
    expect(await redirectFrom('/guides/alpha-2')).toMatchObject({
      to: '/buying-guides/alpha-2',
    });
  });

  it('refuses folders of sites the editor has no role on', async () => {
    expect(
      await renameFolder(studioAs(payload, outsider), site, guides, { name: 'X', slug: 'x' }),
    ).toMatchObject({ ok: false });
  });
});

describe('renaming an author', () => {
  const author = (id: number, draft: boolean) =>
    payload.findByID({ collection: 'authors', id, draft, depth: 0, ...asSuper });
  const newAuthor = (name: string, slug: string) =>
    payload
      .create({
        collection: 'authors',
        data: { site, name, slug, _status: 'published' } as never,
        ...asSuper,
      })
      .then((doc) => doc.id);

  it('moves a live profile to the new slug, leaving a redirect from its old address', async () => {
    const id = await newAuthor('Jane Doe', 'jane-doe');
    const result = await renameAuthor(studioAs(payload, editor), site, id, {
      name: 'Jane Smith',
      slug: 'jane-smith',
    });
    expect(result).toEqual({ ok: true, path: '/authors/jane-smith' });
    expect(await author(id, false)).toMatchObject({
      name: 'Jane Smith',
      slug: 'jane-smith',
      path: '/authors/jane-smith',
      _status: 'published',
    });
    expect(await redirectFrom('/authors/jane-doe')).toMatchObject({ to: '/authors/jane-smith' });
  });

  it('renames an author with unpublished changes in the draft only', async () => {
    const id = await newAuthor('Sam Lee', 'sam-lee');
    await payload.update({
      collection: 'authors',
      id,
      data: { jobTitle: 'unpublished change' } as never,
      draft: true,
      ...asSuper,
    });
    const result = await renameAuthor(studioAs(payload, editor), site, id, {
      name: 'Sam Lee',
      slug: 'samuel-lee',
    });
    expect(result).toMatchObject({
      ok: true,
      path: '/authors/samuel-lee',
      note: expect.any(String),
    });
    expect(await author(id, true)).toMatchObject({ path: '/authors/samuel-lee', _status: 'draft' });
    expect(await author(id, false)).toMatchObject({ path: '/authors/sam-lee' });
  });

  it('refuses a slug another author has, and authors of sites the editor has no role on', async () => {
    const id = await newAuthor('Ann Bo', 'ann-bo');
    expect(
      await renameAuthor(studioAs(payload, editor), site, id, {
        name: 'Ann Bo',
        slug: 'jane-smith',
      }),
    ).toMatchObject({ ok: false, fieldErrors: [expect.objectContaining({ path: 'slug' })] });
    expect(
      await renameAuthor(studioAs(payload, outsider), site, id, { name: 'X', slug: 'x' }),
    ).toMatchObject({ ok: false });
  });
});
