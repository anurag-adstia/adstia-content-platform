import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { studioAs } from './lib/local';

/** Saved sections: who may save, see, rename and delete them (studio-admin.md §19.2). */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let other: number;
let admin: User;
let editor: User;
let colleague: User;
let reviewer: User;
let outsider: User;

const block = { id: 'a'.repeat(24), blockType: 'faq', faqItem: [] };
const save = (user: User, name: string, siteId = site) =>
  studioAs(payload, user).saveSection(siteId, {
    name,
    kind: 'block',
    blockType: 'faq',
    summary: 'FAQ',
    data: block,
  });

beforeAll(async () => {
  payload = await testPayload();
  await makeUser(payload, 'saved-super@test.dev', 'member');
  site = (await makeSite(payload, 'saved-site')).id;
  other = (await makeSite(payload, 'saved-other')).id;
  admin = (await makeUser(payload, 'saved-admin@test.dev', 'member', [
    { site, role: 'site-admin' },
  ]))!;
  editor = (await makeUser(payload, 'saved-editor@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  colleague = (await makeUser(payload, 'saved-colleague@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  reviewer = (await makeUser(payload, 'saved-reviewer@test.dev', 'member', [
    { site, role: 'reviewer' },
  ]))!;
  outsider = (await makeUser(payload, 'saved-outsider@test.dev', 'member', [
    { site: other, role: 'editor' },
  ]))!;
});

describe('saving', () => {
  it('saves for the site, recording who saved it', async () => {
    const result = await save(editor, 'Editor FAQ');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const doc = await payload.findByID({
      collection: 'saved-sections',
      id: result.doc.id,
      depth: 0,
      overrideAccess: true,
    });
    expect(doc).toMatchObject({ name: 'Editor FAQ', kind: 'block', site, savedBy: editor.id });
    expect(doc.data).toEqual(block);
  });

  it('ignores a savedBy sent with the request', async () => {
    const result = await studioAs(payload, editor).saveSection(site, {
      name: 'Spoofed',
      kind: 'block',
      blockType: 'faq',
      data: block,
      savedBy: colleague.id,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const doc = await payload.findByID({
      collection: 'saved-sections',
      id: result.doc.id,
      depth: 0,
      overrideAccess: true,
    });
    expect(doc.savedBy).toBe(editor.id);
  });

  it('refuses reviewers, other sites and sections over 1 MB', async () => {
    expect((await save(reviewer, 'No')).ok).toBe(false);
    expect((await save(outsider, 'No')).ok).toBe(false);
    const big = await studioAs(payload, editor).saveSection(site, {
      name: 'Big',
      kind: 'block',
      blockType: 'faq',
      data: { ...block, text: 'x'.repeat(1_100_000) },
    });
    expect(big).toMatchObject({ ok: false });
  });
});

describe('listing', () => {
  it('shows the site team its sections, with who may delete each', async () => {
    const list = await studioAs(payload, colleague).savedSections(site);
    expect(list?.map((row) => row.name)).toEqual(expect.arrayContaining(['Editor FAQ', 'Spoofed']));
    expect(list?.every((row) => row.canDelete === false)).toBe(true);
    const own = await studioAs(payload, editor).savedSections(site);
    expect(own?.find((row) => row.name === 'Editor FAQ')).toMatchObject({
      canDelete: true,
      savedBy: expect.any(String),
      summary: 'FAQ',
    });
    expect(
      (await studioAs(payload, admin).savedSections(site))?.every((row) => row.canDelete),
    ).toBe(true);
  });

  it('shows nothing to other sites', async () => {
    expect(await studioAs(payload, outsider).savedSections(site)).toBeNull();
  });

  it('gives the data to insert', async () => {
    const [first] = (await studioAs(payload, colleague).savedSections(site)) ?? [];
    const data = await studioAs(payload, colleague).savedSectionData(first!.id);
    expect(data).toMatchObject({ kind: 'block', data: block });
    expect(await studioAs(payload, outsider).savedSectionData(first!.id)).toBeNull();
  });
});

describe('renaming and deleting', () => {
  it('lets editors rename', async () => {
    const made = await save(editor, 'To rename');
    if (!made.ok) throw new Error('not saved');
    expect((await studioAs(payload, colleague).renameSection(made.doc.id, 'Renamed')).ok).toBe(
      true,
    );
    expect((await studioAs(payload, outsider).renameSection(made.doc.id, 'X')).ok).toBe(false);
  });

  it('lets whoever saved it, or a site admin, delete it; not a colleague', async () => {
    const mine = await save(editor, 'Mine');
    const theirs = await save(colleague, 'Theirs');
    if (!mine.ok || !theirs.ok) throw new Error('not saved');
    expect((await studioAs(payload, colleague).deleteSection(mine.doc.id)).ok).toBe(false);
    expect((await studioAs(payload, outsider).deleteSection(mine.doc.id)).ok).toBe(false);
    expect((await studioAs(payload, editor).deleteSection(mine.doc.id)).ok).toBe(true);
    expect((await studioAs(payload, admin).deleteSection(theirs.doc.id)).ok).toBe(true);
  });
});
