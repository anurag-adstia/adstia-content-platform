import { describe, expect, it } from 'vitest';

import { acceptFor, PDF_ACCEPT, UPLOAD_ACCEPT, uploadProblem } from './uploads';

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
});
