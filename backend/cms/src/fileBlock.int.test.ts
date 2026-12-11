/**
 * The File block (blocks/content.ts): a PDF in rich text. The CMS keeps it to PDFs when saving,
 * not just in the studio's picker, and the site gets the file's details with the page.
 */
import type { Payload } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { makeSite, testPayload } from '../test/helpers';

const asSuper = { overrideAccess: true } as const;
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
const pngBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** A page whose content section's rich text holds one File block. */
const pageWith = (site: number, name: string, file: number | null) => ({
  site,
  name,
  template: 'insurance',
  contentSections: [
    {
      contentSection: [
        {
          blockType: 'contentSection',
          content: {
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
                  fields: {
                    id: `file-${name}`,
                    blockName: '',
                    blockType: 'file',
                    file,
                    title: 'Plan guide',
                    // A setting the block no longer has (the PDF shown in the page): blocks
                    // saved with it must still save and publish.
                    display: 'preview',
                  },
                },
              ],
            },
          },
        },
      ],
    },
  ],
});

describe('File block', () => {
  let payload: Payload;
  let site: number;
  let pdf: number;
  let png: number;
  const pages: number[] = [];

  beforeAll(async () => {
    payload = await testPayload();
    site = (await makeSite(payload, 'file-block')).id;
    pdf = (
      await payload.create({
        collection: 'media',
        data: { site, alt: 'Plan guide' },
        file: { data: pdfBytes, mimetype: 'application/pdf', name: 'plan-guide.pdf', size: pdfBytes.length },
        ...asSuper,
      })
    ).id;
    png = (
      await payload.create({
        collection: 'media',
        data: { site, alt: 'Logo' },
        file: { data: pngBytes, mimetype: 'image/png', name: 'file-block-logo.png', size: pngBytes.length },
        ...asSuper,
      })
    ).id;
  });

  // Deleting the documents removes their files from backend/cms/media too.
  afterAll(async () => {
    for (const id of pages) await payload.delete({ collection: 'pages', id, ...asSuper });
    for (const id of [pdf, png].filter(Boolean)) {
      await payload.delete({ collection: 'media', id, ...asSuper });
    }
    if (site) await payload.delete({ collection: 'sites', id: site, ...asSuper });
  });

  it('publishes with a PDF, which the page brings with it', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { ...pageWith(site, 'With PDF', pdf), _status: 'published' } as never,
      ...asSuper,
    });
    pages.push(page.id);
    const read = await payload.findByID({ collection: 'pages', id: page.id, depth: 2, ...asSuper });
    const section = read.contentSections?.[0]?.contentSection?.[0] as {
      content?: { root: { children: { fields?: { file?: unknown } }[] } };
    };
    expect(section.content?.root.children[0]?.fields?.file).toMatchObject({
      id: pdf,
      filename: 'plan-guide.pdf',
      mimeType: 'application/pdf',
      filesize: pdfBytes.length,
    });
  });

  it('refuses a file that is not a PDF', async () => {
    await expect(
      payload.create({
        collection: 'pages',
        data: { ...pageWith(site, 'With PNG', png), _status: 'published' } as never,
        ...asSuper,
      }),
    ).rejects.toMatchObject({
      data: { errors: [expect.objectContaining({ message: expect.stringMatching(/invalid selections/) })] },
    });
  });

  it('needs its file to publish; a draft may wait for it', async () => {
    await expect(
      payload.create({
        collection: 'pages',
        data: { ...pageWith(site, 'No file', null), _status: 'published' } as never,
        ...asSuper,
      }),
    ).rejects.toThrow(/file/);
    const draft = await payload.create({
      collection: 'pages',
      data: pageWith(site, 'Draft no file', null) as never,
      draft: true,
      ...asSuper,
    });
    pages.push(draft.id);
    expect(draft.id).toBeTruthy();
  });
});
