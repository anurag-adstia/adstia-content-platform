import type { Payload, PayloadRequest } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { expectValidationError, makeSite, makeUser, testPayload } from '../../test/helpers';
import { lockAdminOnly } from './lib/adminOnly';
import { findField } from './lib/selection';

/**
 * A page's own structured data and head code (pages → SEO → Structured data & code): who may set
 * them, what the CMS accepts, and how the studio shows them.
 */

const asSuper = { overrideAccess: true } as const;
const HOW_TO = JSON.stringify({ '@type': 'HowTo', name: 'File a claim' });
const PIXEL = '<script async src="https://pixel.example.com/p.js"></script>';

let payload: Payload;
let site: number;
let otherSite: number;
let superAdmin: PayloadRequest['user'];
let editor: PayloadRequest['user'];
let admin: PayloadRequest['user'];
let otherAdmin: PayloadRequest['user'];
const pages: number[] = [];

const as = (user: PayloadRequest['user']) => ({ user, overrideAccess: false }) as const;

const makePage = async (user: PayloadRequest['user'], data: Record<string, unknown>) => {
  const page = await payload.create({
    collection: 'pages',
    data: { site, name: `Code page ${pages.length}`, template: 'legal', ...data } as never,
    draft: true,
    ...as(user),
  });
  pages.push(page.id);
  return page;
};

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'page-code-site')).id;
  otherSite = (await makeSite(payload, 'page-code-other')).id;
  // The first user of an empty database becomes a super-admin: not one of the users tested.
  superAdmin = await makeUser(payload, 'page-code-super@example.test', 'member');
  editor = await makeUser(payload, 'page-code-editor@example.test', 'member', [
    { site, role: 'editor' },
  ]);
  admin = await makeUser(payload, 'page-code-admin@example.test', 'member', [
    { site, role: 'site-admin' },
  ]);
  otherAdmin = await makeUser(payload, 'page-code-other-admin@example.test', 'member', [
    { site, role: 'editor' },
    { site: otherSite, role: 'site-admin' },
  ]);
});

afterAll(async () => {
  for (const id of pages) await payload.delete({ collection: 'pages', id, ...asSuper });
  for (const user of [superAdmin, editor, admin, otherAdmin]) {
    if (user) await payload.delete({ collection: 'users', id: user.id, ...asSuper });
  }
  for (const id of [site, otherSite]) {
    if (id) await payload.delete({ collection: 'sites', id, ...asSuper });
  }
});

describe('a page’s structured data and head code', () => {
  it('lets editors set extra JSON-LD, but only site admins the head code', async () => {
    const byEditor = await makePage(editor, { extraSchema: HOW_TO, headCode: PIXEL });
    expect(byEditor.extraSchema).toBe(HOW_TO);
    // What an editor sends for the head code is ignored, on create and on update.
    expect(byEditor.headCode ?? null).toBeNull();
    const edited = await payload.update({
      collection: 'pages',
      id: byEditor.id,
      data: { headCode: PIXEL } as never,
      draft: true,
      ...as(editor),
    });
    expect(edited.headCode ?? null).toBeNull();

    const byAdmin = await payload.update({
      collection: 'pages',
      id: byEditor.id,
      data: { headCode: PIXEL } as never,
      draft: true,
      ...as(admin),
    });
    expect(byAdmin.headCode).toBe(PIXEL);

    // An editor's later save keeps the admin's code; their change to it is ignored.
    const kept = await payload.update({
      collection: 'pages',
      id: byEditor.id,
      data: { headCode: '', metaTitle: 'Edited by the editor' } as never,
      draft: true,
      ...as(editor),
    });
    expect(kept).toMatchObject({ headCode: PIXEL, metaTitle: 'Edited by the editor' });

    // A site admin of another site, who only edits this one, is an editor here.
    const elsewhere = await payload.update({
      collection: 'pages',
      id: byEditor.id,
      data: { headCode: '<meta name="x" content="y">' } as never,
      draft: true,
      ...as(otherAdmin),
    });
    expect(elsewhere.headCode).toBe(PIXEL);
  });

  it('refuses what is not JSON-LD, or not head code, on publish', async () => {
    const page = await makePage(admin, { slug: 'page-code-publish', title: 'Terms' });
    const publish = (data: Record<string, unknown>) =>
      payload.update({
        collection: 'pages',
        id: page.id,
        data: { ...data, _status: 'published' } as never,
        ...as(admin),
      });
    await expectValidationError(
      publish({ extraSchema: '{ "@type": "HowTo", }' }),
      'extraSchema',
      /Not valid JSON/,
    );
    await expectValidationError(
      publish({ extraSchema: '<script>alert(1)</script>' }),
      'extraSchema',
      /Only JSON-LD/,
    );
    await expectValidationError(publish({ headCode: '<div>hi</div>' }), 'headCode', /<div>/);
    // Pasted with its script tag, as schema generators give it: accepted as written.
    const wrapped = `<script type="application/ld+json">${HOW_TO}</script>`;
    const published = await publish({ extraSchema: wrapped, headCode: PIXEL });
    expect(published).toMatchObject({ extraSchema: wrapped, headCode: PIXEL });
  });

  it('shows both as code in the studio, the head code read-only for non-admins', () => {
    const fields = buildStudioSchema(payload.config).pages;
    expect(findField(fields, 'extraSchema')).toMatchObject({ appearance: 'code' });
    expect(findField(fields, 'extraSchema')).not.toHaveProperty('adminOnly');
    expect(findField(fields, 'headCode')).toMatchObject({ appearance: 'code', adminOnly: true });
    const locked = lockAdminOnly(fields);
    expect(findField(locked, 'headCode')).toMatchObject({
      readOnly: true,
      description: expect.stringMatching(/Only site admins can change this\.$/),
    });
    expect(findField(locked, 'extraSchema')?.readOnly).toBeUndefined();
    // The retired Schema type setting is kept but not shown.
    expect(findField(fields, 'schemaType')?.hidden).toBe(true);
  });
});
