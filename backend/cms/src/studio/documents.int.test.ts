import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { makePdf } from '../../test/pdf';
import { aiContextFor } from './lib/ai/knowledge-server';
import { studioAs } from './lib/local';

/**
 * Reference documents (studio-ai-knowledge.md §3.3, §4.4): uploads are read into chunks, only
 * site-admins add them, only the site's members read them, and a topic's documents are sent
 * as the extracts that match the request.
 */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let other: number;
let admin: User;
let editor: User;
let outsider: User;

const upload = (user: User, siteId: number, data: Buffer, mimetype: string, name: string) =>
  payload.create({
    collection: 'ai-documents',
    data: { site: siteId } as never,
    file: { data, mimetype, name, size: data.length },
    user,
    overrideAccess: false,
  });

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'documents-site')).id;
  other = (await makeSite(payload, 'documents-other')).id;
  admin = (await makeUser(payload, 'documents-admin@test.dev', 'member', [
    { site, role: 'site-admin' },
  ]))!;
  editor = (await makeUser(payload, 'documents-editor@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  outsider = (await makeUser(payload, 'documents-outsider@test.dev', 'member', [
    { site: other, role: 'site-admin' },
  ]))!;
});

describe('AI documents', () => {
  let pdf: number;
  let notes: number;
  let scanned: number;

  it('reads an uploaded PDF and text file into chunks with their page', async () => {
    const doc = await upload(
      admin,
      site,
      makePdf([
        'Pet plan deductibles are 250, 500 or 1000 dollars a year.',
        'Reimbursement is 70, 80 or 90 percent of the vet bill after the deductible.',
      ]),
      'application/pdf',
      'Pet plan brochure.pdf',
    );
    pdf = doc.id;
    expect(doc).toMatchObject({ title: 'Pet plan brochure', status: 'ready', pages: 2 });
    expect((doc as unknown as { chunks: { page: number }[] }).chunks.map((c) => c.page)).toEqual([
      1, 2,
    ]);

    const text = await upload(
      admin,
      site,
      Buffer.from('Wellness add-on covers vaccines, flea treatment and dental cleaning.'),
      'text/plain',
      'wellness.txt',
    );
    notes = text.id;
    expect(text).toMatchObject({ status: 'ready', pages: 1 });

    const empty = await upload(admin, site, makePdf(['']), 'application/pdf', 'scan.pdf');
    scanned = empty.id;
    expect(empty).toMatchObject({ status: 'no-text', characters: 0 });
  });

  it('only site-admins upload; only the site reads them', async () => {
    await expect(
      upload(
        editor,
        site,
        Buffer.from('Some text that is long enough to keep.'),
        'text/plain',
        'e.txt',
      ),
    ).rejects.toThrow();
    await expect(
      upload(
        outsider,
        site,
        Buffer.from('Some text that is long enough to keep.'),
        'text/plain',
        'o.txt',
      ),
    ).rejects.toThrow();
    const read = (user: User) =>
      payload.find({ collection: 'ai-documents', user, overrideAccess: false, depth: 0 });
    expect((await read(editor)).docs.map((doc) => doc.id).sort()).toEqual(
      [pdf, notes, scanned].sort(),
    );
    expect((await read(outsider)).docs).toEqual([]);
  });

  it("are sent as the topic's matching extracts, never another site's or unreadable ones", async () => {
    const theirs = await upload(
      outsider,
      other,
      Buffer.from('Other site secret pricing for vaccines and dental care.'),
      'text/plain',
      'theirs.txt',
    );
    const guide = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Pet',
      instructions: 'Pet pages.',
      documents: [pdf, notes, scanned],
    });
    expect(guide.ok).toBe(true);
    if (!guide.ok) return;
    // A topic cannot list another site's document.
    expect(
      (await studioAs(payload, admin).saveAiGuide(site, guide.doc.id, { documents: [theirs.id] }))
        .ok,
    ).toBe(false);

    const cms = studioAs(payload, editor);
    const all = await aiContextFor(cms, site, { guide: guide.doc.id }, { query: 'vaccines' });
    expect(all.used).toEqual(['Topic: Pet', 'Document: Pet plan brochure', 'Document: wellness']);
    const labels = all.blocks.map((block) => block.label);
    expect(labels).toContain('Document: Pet plan brochure, page 2');
    expect(all.blocks.find((b) => b.label === 'Document: wellness, page 1')?.kind).toBe(
      'reference',
    );

    // No query (✨): no documents.
    const assist = await aiContextFor(cms, site, { guide: guide.doc.id });
    expect(assist.used).toEqual(['Topic: Pet']);
  });
});
