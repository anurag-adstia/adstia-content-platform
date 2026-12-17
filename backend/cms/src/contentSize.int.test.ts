import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { contentSizeOf } from './lib/contentSize';
import { listContent, parseContentQuery } from './studio/content';
import { makeSite, makeUser, testPayload } from '../test/helpers';

/** Page and folder content sizes: stored on save, totalled per folder, shown in both lists. */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let editor: User;
const ids = {} as Record<'top' | 'sub' | 'empty' | 'small' | 'big' | 'deep', number>;
const as = (user: User) => ({ user, overrideAccess: false }) as const;

const sizeOf = async (id: number, draft = false) => {
  const doc = await payload.findByID({ collection: 'pages', id, draft, depth: 0, ...as(editor) });
  return doc.contentSize as number;
};

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'size-a')).id;
  editor = (await makeUser(payload, 'size-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;

  const folder = (name: string, parent?: number) =>
    payload
      .create({ collection: 'folders', data: { site, name, parent }, ...as(editor) })
      .then((doc) => doc.id);
  ids.top = await folder('Top');
  ids.sub = await folder('Sub', ids.top);
  ids.empty = await folder('Empty');

  const page = (name: string, folderId: number, extra: Record<string, unknown> = {}) =>
    payload
      .create({
        collection: 'pages',
        data: { site, name, template: 'about', folder: folderId, _status: 'published', ...extra },
        ...as(editor),
      })
      .then((doc) => doc.id);
  ids.small = await page('Small', ids.top);
  ids.big = await page('Big', ids.top, { metaDescription: 'x'.repeat(5000) });
  ids.deep = await page('Deep', ids.sub);
});

describe('page content size', () => {
  it('is stored on create and grows with the content', async () => {
    const small = await sizeOf(ids.small);
    const big = await sizeOf(ids.big);
    expect(small).toBeGreaterThan(0);
    expect(big - small).toBeGreaterThanOrEqual(5000);
  });

  it('matches the saved document (bookkeeping fields aside)', async () => {
    const doc = await payload.findByID({
      collection: 'pages',
      id: ids.small,
      depth: 0,
      ...as(editor),
    });
    expect(contentSizeOf(doc as never)).toBe(doc.contentSize);
  });

  it('follows a partial update and a draft', async () => {
    const before = await sizeOf(ids.small);
    await payload.update({
      collection: 'pages',
      id: ids.small,
      data: { metaDescription: 'y'.repeat(2000) },
      draft: true,
      ...as(editor),
    });
    expect((await sizeOf(ids.small, true)) - before).toBeGreaterThanOrEqual(2000);
    // The published page keeps its size until the draft is published.
    expect(await sizeOf(ids.small)).toBe(before);
  });
});

describe('folder content size', () => {
  it('totals the latest version of every page in the folder and its subfolders', async () => {
    const parsed = parseContentQuery(new URLSearchParams(`site=${site}`))!;
    const top = (await listContent(payload, parsed))!.folders;
    const size = (name: string) => top.find((row) => row.name === name)?.size;
    const [small, big, deep] = await Promise.all([
      sizeOf(ids.small, true),
      sizeOf(ids.big, true),
      sizeOf(ids.deep, true),
    ]);
    expect(size('Top')).toBe(small + big + deep);
    expect(size('Empty')).toBe(0);
  });

  it('is the same in the admin folders list, and only for signed-in readers', async () => {
    const signedIn = await payload.findByID({ collection: 'folders', id: ids.sub, ...as(editor) });
    expect(signedIn.contentSize).toBe(await sizeOf(ids.deep, true));
    const anonymous = await payload.findByID({
      collection: 'folders',
      id: ids.sub,
      overrideAccess: true,
    });
    expect(anonymous.contentSize ?? null).toBeNull();
  });
});

describe('studio page rows', () => {
  it('carry the latest version size', async () => {
    const parsed = parseContentQuery(
      new URLSearchParams(`site=${site}&folder=${encodeURIComponent('/top')}`),
    );
    const rows = (await listContent(payload, parsed!))!.pages;
    const small = rows.find((row) => row.name === 'Small');
    expect(small?.size).toBe(await sizeOf(ids.small, true));
  });
});
