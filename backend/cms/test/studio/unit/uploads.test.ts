import { describe, expect, it } from 'vitest';

import { MAX_UPLOAD_BYTES, uploadProblem } from '@/studio/lib/uploads';

const file = (type: string, size = 1000) => ({ name: 'f', type, size });

describe('uploadProblem', () => {
  it('accepts images and PDFs with alt text', () => {
    for (const type of [
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'image/avif',
      'application/pdf',
    ]) {
      expect(uploadProblem(file(type), 'A logo')).toBeNull();
    }
  });

  it('refuses SVG, other types, empty and large files', () => {
    expect(uploadProblem(file('image/svg+xml'), 'x')).toMatch(/SVG/);
    expect(uploadProblem(file('text/html'), 'x')).toMatch(/image .* or a PDF/);
    expect(uploadProblem(file('image/png', 0), 'x')).toBe('Choose a file.');
    expect(uploadProblem(null, 'x')).toBe('Choose a file.');
    expect(uploadProblem(file('image/png', MAX_UPLOAD_BYTES + 1), 'x')).toMatch(/10 MB/);
    expect(uploadProblem(file('image/png', MAX_UPLOAD_BYTES), 'x')).toBeNull();
  });

  it('needs alt text, of a sensible length', () => {
    expect(uploadProblem(file('image/png'), '   ')).toMatch(/Describe the image/);
    expect(uploadProblem(file('image/png'), 'x'.repeat(301))).toMatch(/300/);
  });
});
