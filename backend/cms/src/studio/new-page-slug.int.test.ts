import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { studioAs } from './lib/local';
import { slugAddressTaken, typedSlug } from './lib/new-page-slug';

/** The slug typed in New page, blank or with AI (studio-admin.md "Create new"). */

const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let site: number;
let guides: number;
let editor: NonNullable<PayloadRequest['user']>;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'slug-site')).id;
  editor = (await makeUser(payload, 'slug-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;
  guides = (
    await payload.create({ collection: 'folders', data: { site, name: 'Guides' }, ...asSuper })
  ).id;
  await payload.create({
    collection: 'pages',
    data: { site, name: 'Gap cover', template: 'insurance', folder: guides } as never,
    draft: true,
    ...asSuper,
  });
});

describe('typedSlug', () => {
  it('is null when left empty, so the slug is made from the name', () => {
    expect(typedSlug('')).toEqual({ ok: true, slug: null });
    expect(typedSlug(undefined)).toEqual({ ok: true, slug: null });
    expect(typedSlug('  /gap-cover/ ')).toEqual({ ok: true, slug: 'gap-cover' });
  });

  it('refuses more than one URL segment', () => {
    expect(typedSlug('gap cover')).toMatchObject({ ok: false });
    expect(typedSlug('guides/gap-cover')).toMatchObject({ ok: false });
  });
});

describe('slugAddressTaken', () => {
  it('names a taken address in the chosen folder', async () => {
    const cms = studioAs(payload, editor);
    expect(await slugAddressTaken(cms, site, guides, 'gap-cover')).toContain('/guides/gap-cover');
  });

  it('is null for a free address, or the same slug in another folder', async () => {
    const cms = studioAs(payload, editor);
    expect(await slugAddressTaken(cms, site, guides, 'new-one')).toBeNull();
    expect(await slugAddressTaken(cms, site, null, 'gap-cover')).toBeNull();
  });
});
