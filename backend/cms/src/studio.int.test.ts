import { signPreviewToken } from '@adstia/sdk';
import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { issuePreviewToken, readPreviewPage } from './endpoints/studio';
import { validateFavorites } from './collections/Users';
import { buildStudioSchema } from './lib/studioSchema';
import { makeSite, makeUser, testPayload } from '../test/helpers';

const SECRET = 'studio-preview-test-secret-of-32-chars!';
const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let siteA: number;
let siteB: number;
let editorA: NonNullable<PayloadRequest['user']>;
let editorB: NonNullable<PayloadRequest['user']>;
let pageId: number;

beforeAll(async () => {
  payload = await testPayload();
  // The first account of a fresh database becomes a super-admin (Users hook): take that slot,
  // so the editors below are plain site members.
  await makeUser(payload, 'studio-super@test.dev', 'member');
  siteA = (await makeSite(payload, 'studio-a')).id;
  siteB = (await makeSite(payload, 'studio-b')).id;
  editorA = (await makeUser(payload, 'studio-a@test.dev', 'member', [
    { site: siteA, role: 'editor' },
  ]))!;
  editorB = (await makeUser(payload, 'studio-b@test.dev', 'member', [
    { site: siteB, role: 'editor' },
  ]))!;
  const page = await payload.create({
    collection: 'pages',
    data: { site: siteA, name: 'Preview me', template: 'about', _status: 'published' },
    ...asSuper,
  });
  pageId = page.id;
  // An unpublished change: the preview must show it, the public site must not.
  await payload.update({
    collection: 'pages',
    id: pageId,
    data: { name: 'Preview me (draft)' },
    draft: true,
    ...asSuper,
  });
});

describe('studio schema contract', () => {
  it('describes every page field and block of the real config', () => {
    const schema = buildStudioSchema(payload.config);
    expect(schema.version).toMatch(/^[0-9a-f]{16}$/);
    expect(Object.keys(schema.blocks).length).toBeGreaterThan(20);
    const accepted = new Set<string>();
    JSON.stringify(schema, (key, value: unknown) => {
      if (key === 'blocks' && Array.isArray(value)) value.forEach((slug) => accepted.add(slug));
      return value;
    });
    for (const slug of accepted) expect(schema.blocks, `block "${slug}"`).toHaveProperty(slug);
    expect(buildStudioSchema(payload.config).version).toBe(schema.version);
  });

  it('describes every collection a field points to', () => {
    const schema = buildStudioSchema(payload.config);
    const targets = new Set<string>();
    JSON.stringify(schema.blocks, (key, value: unknown) => {
      if (key === 'relationTo') [value].flat().forEach((slug) => targets.add(String(slug)));
      return value;
    });
    for (const slug of targets) expect(schema.collections, slug).toHaveProperty(slug);
    expect(schema.collections.media).toMatchObject({ upload: true, useAsTitle: 'filename' });
    expect(schema.collections.authors).toMatchObject({ upload: false, siteScoped: true });
    expect(schema.collections.pages).toMatchObject({ useAsTitle: 'name', siteScoped: true });
  });
});

describe('preview tokens', () => {
  it('are issued for a page the editor can read, with its site and path', async () => {
    const result = await issuePreviewToken(payload, editorA, pageId, SECRET);
    expect(result).toMatchObject({ ok: true, pageId, siteId: siteA, path: '/preview-me' });
  });

  it("are refused for another site's page and for bad ids", async () => {
    await expect(issuePreviewToken(payload, editorB, pageId, SECRET)).resolves.toEqual({
      ok: false,
      status: 404,
    });
    for (const bad of ['1', -1, 1.5, null, undefined]) {
      await expect(issuePreviewToken(payload, editorA, bad, SECRET)).resolves.toEqual({
        ok: false,
        status: 400,
      });
    }
    await expect(issuePreviewToken(payload, editorA, 999_999, SECRET)).resolves.toEqual({
      ok: false,
      status: 404,
    });
  });
});

describe('preview page', () => {
  const tokenFor = async (user: typeof editorA, now = Date.now()) => {
    const result = await issuePreviewToken(payload, user, pageId, SECRET, now);
    if (!result.ok) throw new Error('no token');
    return result.token;
  };

  it('returns the latest draft, populated', async () => {
    const page = await readPreviewPage(payload, await tokenFor(editorA), SECRET);
    expect(page).toMatchObject({ id: pageId, name: 'Preview me (draft)' });
  });

  it('refuses expired, forged and wrongly signed tokens', async () => {
    const expired = await tokenFor(editorA, Date.now() - 2 * 60 * 60 * 1000);
    await expect(readPreviewPage(payload, expired, SECRET)).resolves.toBeNull();
    await expect(
      readPreviewPage(payload, await tokenFor(editorA), 'x'.repeat(40)),
    ).resolves.toBeNull();
    await expect(readPreviewPage(payload, 'not-a-token', SECRET)).resolves.toBeNull();
    // Validly signed, but naming the wrong site for the page.
    const wrongSite = await signPreviewToken(SECRET, {
      pageId,
      siteId: siteB,
      userId: editorA.id as number,
      exp: Date.now() / 1000 + 60,
    });
    await expect(readPreviewPage(payload, wrongSite, SECRET)).resolves.toBeNull();
  });

  it("follows the user's current access, not the access at signing time", async () => {
    const token = await tokenFor(editorA);
    await payload.update({
      collection: 'users',
      id: editorA.id,
      data: { sites: [{ site: siteB, role: 'editor' }] },
      ...asSuper,
    });
    await expect(readPreviewPage(payload, token, SECRET)).resolves.toBeNull();
    await payload.update({
      collection: 'users',
      id: editorA.id,
      data: { sites: [{ site: siteA, role: 'editor' }] },
      ...asSuper,
    });
    await expect(readPreviewPage(payload, token, SECRET)).resolves.not.toBeNull();
  });
});

describe('studio favourites', () => {
  it('are a list of site ids and page ids', () => {
    expect(validateFavorites({ sites: [1], pages: [2, 3] })).toBe(true);
    expect(validateFavorites(null)).toBe(true);
    expect(validateFavorites({ sites: ['1'] })).toMatch(/list of ids/);
    expect(validateFavorites({ other: [] })).toMatch(/Unknown/);
    expect(validateFavorites([1])).toMatch(/object/);
  });

  it('are changed by their own user only', async () => {
    await payload.update({
      collection: 'users',
      id: editorA.id,
      data: { studioFavorites: { sites: [siteA], pages: [pageId] } },
      overrideAccess: false,
      user: editorA,
    });
    const self = await payload.findByID({ collection: 'users', id: editorA.id, ...asSuper });
    expect(self.studioFavorites).toEqual({ sites: [siteA], pages: [pageId] });
    await expect(
      payload.update({
        collection: 'users',
        id: editorA.id,
        data: { studioFavorites: { sites: [] } },
        overrideAccess: false,
        user: editorB,
      }),
    ).rejects.toThrow();
  });
});

describe('the studio inside Payload’s admin (studio-in-admin.md §2)', () => {
  it('registers each studio screen as a full-screen view under /studio, in the import map', async () => {
    const { readFile } = await import('node:fs/promises');
    const importMap = await readFile(
      new URL('./app/(payload)/admin/importMap.js', import.meta.url),
      'utf8',
    );
    const views = Object.entries(payload.config.admin.components?.views ?? {}).filter(([key]) =>
      key.startsWith('studio'),
    );
    expect(views.map(([, view]) => view.path)).toContain('/studio');
    for (const [, view] of views) {
      // A path of its own (not a collection or global): Payload renders it with no template.
      expect(view.path).toMatch(/^\/studio(\/|$)/);
      expect(importMap).toContain(`"${String(view.Component)}"`);
    }
  });
});

describe('author preview (studio-editor-in-content.md §7)', () => {
  it("issues a token for an author's page and reads the author's latest draft", async () => {
    const author = await payload.create({
      collection: 'authors',
      data: { site: siteA, name: 'Preview Author', _status: 'published' },
      overrideAccess: true,
    });
    await payload.update({
      collection: 'authors',
      id: author.id,
      data: { jobTitle: 'Draft title' },
      draft: true,
      overrideAccess: true,
    });
    const issued = await issuePreviewToken(
      payload,
      editorA,
      author.id,
      SECRET,
      Date.now(),
      'authors',
    );
    expect(issued).toMatchObject({ ok: true, path: '/authors/preview-author', siteId: siteA });
    if (!issued.ok) throw new Error('no token');
    const doc = await readPreviewPage(payload, issued.token, SECRET);
    expect(doc).toMatchObject({ id: author.id, name: 'Preview Author', jobTitle: 'Draft title' });
    // Another site's editor gets none.
    await expect(
      issuePreviewToken(payload, editorB, author.id, SECRET, Date.now(), 'authors'),
    ).resolves.toEqual({ ok: false, status: 404 });
  });
});
