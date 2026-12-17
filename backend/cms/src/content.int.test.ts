import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { expectValidationError, makeSite, makeUser, testPayload } from '../test/helpers';

let payload: Payload;
let siteA: number;
let siteB: number;
let superAdmin: PayloadRequest['user'];
let editorA: PayloadRequest['user'];
let reviewerA: PayloadRequest['user'];

const asSuper = { overrideAccess: true } as const;

async function redirectsOf(site: number) {
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { site: { equals: site } },
    sort: 'from',
    limit: 0,
    ...asSuper,
  });
  return docs.map(({ from, to, source }) => ({ from, to, source }));
}

beforeAll(async () => {
  payload = await testPayload();
  // "The first account" must be this file's: test files share one database and run one at a
  // time in an order of vitest's choosing, so earlier files' users are removed first.
  await payload.delete({ collection: 'users', where: { id: { exists: true } }, ...asSuper });
  siteA = (await makeSite(payload, 'site-a')).id;
  siteB = (await makeSite(payload, 'site-b')).id;
  superAdmin = await makeUser(payload, 'super@test.dev', 'member');
  editorA = await makeUser(payload, 'editor@test.dev', 'member', [{ site: siteA, role: 'editor' }]);
  reviewerA = await makeUser(payload, 'reviewer@test.dev', 'member', [
    { site: siteA, role: 'reviewer' },
  ]);
});

describe('users', () => {
  it('makes the first account a super-admin, later ones members', async () => {
    expect((superAdmin as { role?: string }).role).toBe('super-admin');
    expect((editorA as { role?: string }).role).toBe('member');
  });
});

describe('paths', () => {
  it('builds page paths from folder + slug, and "/" for the home template', async () => {
    const folder = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'Car Insurance' },
      ...asSuper,
    });
    expect(folder.path).toBe('/car-insurance');

    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Best Car Insurance', template: 'insurance', folder: folder.id },
      ...asSuper,
    });
    expect(page.slug).toBe('best-car-insurance');
    expect(page.path).toBe('/car-insurance/best-car-insurance');

    const home = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Home', template: 'home', slug: 'ignored' },
      ...asSuper,
    });
    expect(home.path).toBe('/');
    expect(home.slug).toBeNull();
  });

  it('gives authors /authors/<slug>', async () => {
    const author = await payload.create({
      collection: 'authors',
      data: { site: siteA, name: 'Jane Doe' },
      ...asSuper,
    });
    expect(author.path).toBe('/authors/jane-doe');
  });

  it('rejects a URL already used on the same site, allows it on another site', async () => {
    await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'About', template: 'about' },
      ...asSuper,
    });
    await expectValidationError(
      payload.create({
        collection: 'pages',
        data: { site: siteA, name: 'About', template: 'legal', title: 'x' },
        ...asSuper,
      }),
      'slug',
      /already used on this site/,
    );
    const other = await payload.create({
      collection: 'pages',
      data: { site: siteB, name: 'About', template: 'about' },
      ...asSuper,
    });
    expect(other.path).toBe('/about');
  });

  it('keeps a live address taken while its page is renamed in a draft only', async () => {
    const live = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Live renamed', template: 'about', _status: 'published' },
      ...asSuper,
    });
    expect(live.path).toBe('/live-renamed');
    // Renamed in a draft: the live page is still at /live-renamed.
    await payload.update({
      collection: 'pages',
      id: live.id,
      data: { slug: 'live-new' },
      draft: true,
      ...asSuper,
    });
    await expectValidationError(
      payload.create({
        collection: 'pages',
        data: { site: siteA, name: 'Live renamed', template: 'about' },
        ...asSuper,
      }),
      'slug',
      /still the live address/,
    );
  });

  it('keeps /authors for author pages: no folder may take it', async () => {
    // So no page can clash with an author's path (/authors/<slug>).
    await expectValidationError(
      payload.create({ collection: 'folders', data: { site: siteA, name: 'Authors' }, ...asSuper }),
      'slug',
      /where author pages live/,
    );
  });

  it('rejects folder cycles and parents from another site', async () => {
    const parent = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'P' },
      ...asSuper,
    });
    const child = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'C', parent: parent.id },
      ...asSuper,
    });
    expect(child.path).toBe('/p/c');
    await expectValidationError(
      payload.update({
        collection: 'folders',
        id: parent.id,
        data: { parent: child.id },
        ...asSuper,
      }),
      'parent',
      /inside itself/,
    );

    await expectValidationError(
      payload.create({
        collection: 'folders',
        data: { site: siteB, name: 'X', parent: parent.id },
        ...asSuper,
      }),
      'parent',
      /another site/,
    );
  });
});

describe('moving content', () => {
  it('redirects the old URL when a published page changes slug, without chains', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Geico', template: 'carrier', _status: 'published' },
      ...asSuper,
    });
    expect(page.path).toBe('/geico');

    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: 'geico-review', _status: 'published' },
      ...asSuper,
    });
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: 'geico-2026', _status: 'published' },
      ...asSuper,
    });

    const redirects = (await redirectsOf(siteA)).filter((r) => r.from.startsWith('/geico'));
    expect(redirects).toEqual([
      { from: '/geico', to: '/geico-2026', source: 'auto' },
      { from: '/geico-review', to: '/geico-2026', source: 'auto' },
    ]);

    // Moving back to an old URL removes the redirect away from it.
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: 'geico', _status: 'published' },
      ...asSuper,
    });
    const after = (await redirectsOf(siteA)).filter((r) => r.from.startsWith('/geico'));
    expect(after).toEqual([
      { from: '/geico-2026', to: '/geico', source: 'auto' },
      { from: '/geico-review', to: '/geico', source: 'auto' },
    ]);
  });

  it('does not redirect for an unpublished draft', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Draft Page', template: 'insurance' },
      ...asSuper,
    });
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: 'draft-page-2' },
      draft: true,
      ...asSuper,
    });
    expect((await redirectsOf(siteA)).some((r) => r.from === '/draft-page')).toBe(false);
  });

  it('moves every page in a renamed folder, including subfolders and drafts', async () => {
    const top = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'Home Insurance' },
      ...asSuper,
    });
    const sub = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'Guides', parent: top.id },
      ...asSuper,
    });
    const published = await payload.create({
      collection: 'pages',
      data: {
        site: siteA,
        name: 'Flood',
        template: 'insurance',
        folder: sub.id,
        _status: 'published',
      },
      ...asSuper,
    });
    const draft = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Fire', template: 'insurance', folder: top.id },
      ...asSuper,
    });
    expect(published.path).toBe('/home-insurance/guides/flood');

    await payload.update({
      collection: 'folders',
      id: top.id,
      data: { slug: 'homeowners' },
      ...asSuper,
    });

    const movedSub = await payload.findByID({ collection: 'folders', id: sub.id, ...asSuper });
    expect(movedSub.path).toBe('/homeowners/guides');
    const movedPublished = await payload.findByID({
      collection: 'pages',
      id: published.id,
      ...asSuper,
    });
    expect(movedPublished.path).toBe('/homeowners/guides/flood');
    const movedDraft = await payload.findByID({
      collection: 'pages',
      id: draft.id,
      draft: true,
      ...asSuper,
    });
    expect(movedDraft.path).toBe('/homeowners/fire');

    const redirects = await redirectsOf(siteA);
    expect(redirects).toContainEqual({
      from: '/home-insurance/guides/flood',
      to: '/homeowners/guides/flood',
      source: 'auto',
    });
    // The draft was never live, so its old URL needs no redirect.
    expect(redirects.some((r) => r.from === '/home-insurance/fire')).toBe(false);
  });

  it('refuses to delete a folder that still has pages', async () => {
    const folder = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'Busy' },
      ...asSuper,
    });
    await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Inside', template: 'insurance', folder: folder.id },
      ...asSuper,
    });
    await expectValidationError(
      payload.delete({ collection: 'folders', id: folder.id, ...asSuper }),
      'name',
      /Move or delete them first/,
    );
  });
});

describe('access per site', () => {
  it('lets an editor create pages only on their own site', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Editor Page', template: 'insurance' },
      user: editorA,
      overrideAccess: false,
    });
    expect(page.site).toBeTruthy();
    await expect(
      payload.create({
        collection: 'pages',
        data: { site: siteB, name: 'Sneaky', template: 'insurance' },
        user: editorA,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
  });

  it("hides other sites' documents from members", async () => {
    const { docs } = await payload.find({
      collection: 'pages',
      user: editorA,
      overrideAccess: false,
      draft: true,
      limit: 0,
    });
    expect(docs.length).toBeGreaterThan(0);
    expect(
      docs.every((doc) => (typeof doc.site === 'object' ? doc.site?.id : doc.site) === siteA),
    ).toBe(true);
  });

  it('lets reviewers read but not edit', async () => {
    const { docs } = await payload.find({
      collection: 'pages',
      user: reviewerA,
      overrideAccess: false,
      draft: true,
      limit: 1,
    });
    const target = docs[0]!;
    await expect(
      payload.update({
        collection: 'pages',
        id: target.id,
        data: { name: 'Changed' },
        user: reviewerA,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
  });

  it('does not let an editor delete content', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Keep Me', template: 'insurance' },
      ...asSuper,
    });
    await expect(
      payload.delete({ collection: 'pages', id: page.id, user: editorA, overrideAccess: false }),
    ).rejects.toThrow();
  });

  it('shows anonymous visitors only published pages', async () => {
    const { docs } = await payload.find({ collection: 'pages', overrideAccess: false, limit: 0 });
    expect(docs.length).toBeGreaterThan(0);
    expect(docs.every((doc) => doc._status === 'published')).toBe(true);
  });

  it('does not let members manage users or change their own role', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: { email: 'x@test.dev', password: 'test-password-123', role: 'member' },
        user: editorA,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
    const self = await payload.update({
      collection: 'users',
      id: editorA!.id,
      data: { role: 'super-admin', name: 'Ed' },
      user: editorA,
      overrideAccess: false,
    });
    expect(self.role).toBe('member');
    expect(self.name).toBe('Ed');
  });
});
