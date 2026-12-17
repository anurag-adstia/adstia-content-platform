/**
 * Deleting a file from Assets (studio-admin.md §14.1): where it is used comes from the real
 * schema (a File block inside rich text, a draft and the live page), and only site admins may
 * delete. Deleting empties the file's place in the page, which still saves.
 */
import type { Payload, PayloadRequest } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { studioAs } from '@/studio/lib/local';
import { makeSite, makeUser, testPayload } from '../../test/helpers';

const asSuper = { overrideAccess: true } as const;
const pngBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
/** A valid one-page PDF: objects, then a cross-reference table with their byte offsets. */
function minimalPdf(): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}
const pdfBytes = minimalPdf();

/** Rich text holding one File block with `file`. */
const textWithFile = (file: number) => ({
  root: {
    type: 'root',
    version: 1,
    format: '',
    indent: 0,
    direction: null,
    children: [
      {
        type: 'block',
        version: 2,
        format: '',
        fields: { id: `file-${file}`, blockName: '', blockType: 'file', file, title: 'Guide' },
      },
    ],
  },
});

const pageData = (site: number, name: string, file: number | null) => ({
  site,
  name,
  template: 'insurance',
  contentSections: [
    {
      contentSection: [
        {
          blockType: 'contentSection',
          content: file ? textWithFile(file) : undefined,
        },
      ],
    },
  ],
});

describe('Deleting a file from Assets', () => {
  let payload: Payload;
  let site: number;
  let otherSite: number;
  let admin: NonNullable<PayloadRequest['user']>;
  let editor: NonNullable<PayloadRequest['user']>;
  let pdf: number;
  let png: number;
  let livePage: number;
  let draftPage: number;

  beforeAll(async () => {
    payload = await testPayload();
    // The first account of a fresh database becomes a super-admin: take that slot.
    await makeUser(payload, 'asset-delete-super@test.dev', 'member');
    site = (await makeSite(payload, 'asset-delete')).id;
    otherSite = (await makeSite(payload, 'asset-delete-other')).id;
    admin = (await makeUser(payload, 'asset-delete-admin@test.dev', 'member', [
      { site, role: 'site-admin' },
    ]))!;
    editor = (await makeUser(payload, 'asset-delete-editor@test.dev', 'member', [
      { site, role: 'editor' },
    ]))!;
    pdf = (
      await payload.create({
        collection: 'media',
        data: { site, alt: 'Guide' },
        file: {
          data: pdfBytes,
          mimetype: 'application/pdf',
          name: 'delete-guide.pdf',
          size: pdfBytes.length,
        },
        ...asSuper,
      })
    ).id;
    png = (
      await payload.create({
        collection: 'media',
        data: { site, alt: 'Unused' },
        file: {
          data: pngBytes,
          mimetype: 'image/png',
          name: 'delete-unused.png',
          size: pngBytes.length,
        },
        ...asSuper,
      })
    ).id;
    // Live with the file.
    livePage = (
      await payload.create({
        collection: 'pages',
        data: { ...pageData(site, 'Live guide', pdf), _status: 'published' } as never,
        ...asSuper,
      })
    ).id;
    // Published without it; a later draft adds it.
    draftPage = (
      await payload.create({
        collection: 'pages',
        data: { ...pageData(site, 'Draft guide', null), _status: 'published' } as never,
        ...asSuper,
      })
    ).id;
    await payload.update({
      collection: 'pages',
      id: draftPage,
      data: pageData(site, 'Draft guide', pdf) as never,
      draft: true,
      ...asSuper,
    });
  });

  // Sites stay: their members' rows point to them, and the test database is reset each run.
  afterAll(async () => {
    for (const id of [livePage, draftPage].filter(Boolean)) {
      await payload.delete({ collection: 'pages', id, ...asSuper });
    }
    for (const id of [pdf, png].filter(Boolean)) {
      await payload.delete({ collection: 'media', id, ...asSuper }).catch(() => undefined);
    }
  });

  it('lists the live page and the draft that use a file, and nothing for an unused one', async () => {
    const usage = await studioAs(payload, editor).assetUsage(site, pdf);
    expect(usage?.users.map(({ id, kind, live, draft }) => ({ id, kind, live, draft }))).toEqual([
      { id: livePage, kind: 'page', live: true, draft: true },
      { id: draftPage, kind: 'page', live: false, draft: true },
    ]);
    expect((await studioAs(payload, editor).assetUsage(site, png))?.users).toEqual([]);
  });

  it('answers nothing for a file of another site', async () => {
    expect(await studioAs(payload, editor).assetUsage(otherSite, pdf)).toBeNull();
  });

  it('lets only site admins delete', async () => {
    const refused = await studioAs(payload, editor).deleteAsset(png);
    expect(refused).toMatchObject({ ok: false, status: 403 });
    expect(await studioAs(payload, admin).deleteAsset(png)).toEqual({ ok: true, doc: png });
    png = 0;
  });

  it('empties the file in the pages that used it, which still open and save', async () => {
    expect(await studioAs(payload, admin).deleteAsset(pdf)).toEqual({ ok: true, doc: pdf });
    pdf = 0;
    const live = await payload.findByID({
      collection: 'pages',
      id: livePage,
      depth: 0,
      ...asSuper,
    });
    expect(live.name).toBe('Live guide');
    await payload.update({
      collection: 'pages',
      id: draftPage,
      data: { name: 'Draft guide, saved again' },
      draft: true,
      ...asSuper,
    });
  });
});
