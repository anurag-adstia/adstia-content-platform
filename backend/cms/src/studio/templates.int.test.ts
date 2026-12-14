import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { createFromTemplate, duplicatePage } from './lib/duplicate';
import { studioAs } from './lib/local';

/** New page → Start from a page template (studio-admin.md §17). */

const asSuper = { overrideAccess: true } as const;

let payload: Payload;
let site: number;
let editor: NonNullable<PayloadRequest['user']>;
let outsider: NonNullable<PayloadRequest['user']>;
let guides: number;
let starter: number;
let plain: number;
let carrier: number;

const page = (id: number) =>
  payload.findByID({ collection: 'pages', id, draft: true, depth: 0, ...asSuper });

beforeAll(async () => {
  payload = await testPayload();
  await makeUser(payload, 'tpl-super@test.dev', 'member');
  site = (await makeSite(payload, 'tpl-site')).id;
  const other = (await makeSite(payload, 'tpl-other')).id;
  editor = (await makeUser(payload, 'tpl-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;
  outsider = (await makeUser(payload, 'tpl-outsider@test.dev', 'member', [
    { site: other, role: 'editor' },
  ]))!;
  guides = (
    await payload.create({ collection: 'folders', data: { site, name: 'Guides' }, ...asSuper })
  ).id;
  const templates = (
    await payload.create({ collection: 'folders', data: { site, name: 'Templates' }, ...asSuper })
  ).id;
  // A published template with sections and blocks.
  starter = (
    await payload.create({
      collection: 'pages',
      data: {
        site,
        name: 'Insurance starter',
        template: 'insurance',
        folder: templates,
        isTemplate: true,
        metaDescription: 'starter text',
        contentSections: [
          {
            bgColor: 'light',
            contentSection: [{ blockType: 'contentSection', anchor: 'intro' }],
          },
        ],
        _status: 'published',
      } as never,
      ...asSuper,
    })
  ).id;
  plain = (
    await payload.create({
      collection: 'pages',
      data: { site, name: 'Plain', template: 'insurance', folder: guides } as never,
      draft: true,
      ...asSuper,
    })
  ).id;
  carrier = (
    await payload.create({
      collection: 'pages',
      data: { site, name: 'Carrier starter', template: 'carrier', isTemplate: true } as never,
      draft: true,
      ...asSuper,
    })
  ).id;
});

describe('starting a page from a template', () => {
  it('makes a draft copy under the new name, with its address made from the name', async () => {
    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: starter,
      name: 'Gap Insurance',
      template: 'insurance',
      folder: guides,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const copy = await page(result.id);
    expect(copy).toMatchObject({
      name: 'Gap Insurance',
      slug: 'gap-insurance',
      path: '/guides/gap-insurance',
      _status: 'draft',
      isTemplate: false,
      metaDescription: 'starter text',
      firstPublishedAt: null,
    });
    const sections = (copy as unknown as { contentSections: { contentSection: unknown[] }[] })
      .contentSections;
    expect(sections).toHaveLength(1);
    expect(sections[0]!.contentSection[0]).toMatchObject({
      blockType: 'contentSection',
      anchor: 'intro',
    });
    // The template itself is untouched.
    expect(await page(starter)).toMatchObject({ name: 'Insurance starter', isTemplate: true });
  });

  it('starts from a template that was never published', async () => {
    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: carrier,
      name: 'New carrier review',
      template: 'carrier',
      folder: null,
    });
    expect(result).toMatchObject({ ok: true });
  });

  it('refuses a page that is not a template, or one of another content type', async () => {
    const cms = studioAs(payload, editor);
    const base = { siteId: site, name: 'X', folder: null };
    expect(
      await createFromTemplate(cms, { ...base, from: plain, template: 'insurance' }),
    ).toMatchObject({ ok: false, fieldErrors: [{ path: 'from' }] });
    expect(
      await createFromTemplate(cms, { ...base, from: carrier, template: 'insurance' }),
    ).toMatchObject({ ok: false, message: expect.stringContaining('another content type') });
  });

  it('refuses templates of sites the editor has no role on', async () => {
    const result = await createFromTemplate(studioAs(payload, outsider), {
      siteId: site,
      from: starter,
      name: 'Y',
      template: 'insurance',
      folder: null,
    });
    expect(result.ok).toBe(false);
  });

  it('shows a taken address on the field', async () => {
    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: starter,
      name: 'Plain',
      template: 'insurance',
      folder: guides,
    });
    expect(result.ok).toBe(false);
  });

  it('uses a slug typed in New page instead of one made from the name', async () => {
    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: starter,
      name: 'Gap Insurance Explained',
      slug: 'gap-cover',
      template: 'insurance',
      folder: guides,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(await page(result.id)).toMatchObject({
        name: 'Gap Insurance Explained',
        slug: 'gap-cover',
        path: '/guides/gap-cover',
      });
    }
  });

  it('refuses a typed slug whose address is taken, on the address', async () => {
    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: starter,
      name: 'Another name',
      slug: 'plain',
      template: 'insurance',
      folder: guides,
    });
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: [{ path: expect.stringMatching(/path|slug/) }],
    });
  });

  it('does not make duplicates of a template into templates', async () => {
    const result = await duplicatePage(studioAs(payload, editor), site, starter, {
      name: 'Starter copy',
      slug: 'starter-copy',
      folder: null,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(await page(result.id)).toMatchObject({ isTemplate: false });
  });
});
