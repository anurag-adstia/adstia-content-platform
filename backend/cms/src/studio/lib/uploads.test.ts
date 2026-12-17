import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  acceptFor,
  PDF_ACCEPT,
  sendUpload,
  SIGNED_OUT_MESSAGE,
  UPLOAD_ACCEPT,
  uploadProblem,
} from './uploads';

const pdf = { name: 'guide.pdf', type: 'application/pdf', size: 1000 };
const png = { name: 'logo.png', type: 'image/png', size: 1000 };

describe('uploads', () => {
  it('takes PDFs only for a field filtered to PDFs (the File block)', () => {
    expect(acceptFor({ mimeType: { equals: 'application/pdf' } })).toBe(PDF_ACCEPT);
    expect(acceptFor(undefined)).toBe(UPLOAD_ACCEPT);
    expect(acceptFor({ site: { equals: 1 } })).toBe(UPLOAD_ACCEPT);
    expect(uploadProblem(png, 'Logo', PDF_ACCEPT)).toBe('Choose a PDF file.');
    expect(uploadProblem(pdf, 'Guide', PDF_ACCEPT)).toBeNull();
  });

  it('keeps the library rules elsewhere', () => {
    expect(uploadProblem(png, 'Logo')).toBeNull();
    expect(uploadProblem(pdf, 'Guide')).toBeNull();
    expect(uploadProblem({ ...png, type: 'image/svg+xml' }, 'x')).toMatch(/SVG/);
    expect(uploadProblem({ ...pdf, size: 11 * 1024 * 1024 }, 'x')).toMatch(/10 MB/);
  });

  it('asks to describe a file, or an image', () => {
    expect(uploadProblem(pdf, ' ')).toMatch(/Describe the file/);
    expect(uploadProblem(png, '')).toMatch(/Describe the image/);
    expect(uploadProblem(pdf, 'x'.repeat(301))).toMatch(/description under 300/);
    expect(uploadProblem(png, 'x'.repeat(301))).toMatch(/alt text under 300/);
  });

  describe('sendUpload', () => {
    afterEach(() => vi.unstubAllGlobals());
    const answer = (status: number, body: unknown) =>
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
    const forbidden = { errors: [{ message: 'You are not allowed to perform this action.' }] };

    it('says the session ended when a 403 comes with nobody signed in', async () => {
      answer(403, forbidden);
      const outcome = await sendUpload('/api/media', {}, async () => false);
      expect(outcome).toEqual({ ok: false, message: SIGNED_OUT_MESSAGE, signedOut: true });
    });

    it('keeps "may not upload" when someone is signed in', async () => {
      answer(403, forbidden);
      const outcome = await sendUpload('/api/media', {}, async () => true);
      expect(outcome).toEqual({ ok: false, message: 'You may not upload files to this site.' });
    });

    it('says the session ended on a 401, and returns the new document on success', async () => {
      answer(401, {});
      expect(await sendUpload('/api/media', {})).toMatchObject({ message: SIGNED_OUT_MESSAGE });
      answer(201, { doc: { id: 7 } });
      expect(await sendUpload('/api/media', {})).toEqual({ ok: true, doc: { id: 7 } });
    });

    it('says the CMS cannot be reached when the request fails', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
      expect(await sendUpload('/api/media', {})).toMatchObject({ message: /cannot be reached/ });
    });
  });
});
