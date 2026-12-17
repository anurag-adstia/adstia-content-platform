import { describe, expect, it } from 'vitest';

import { absoluteImageUrl } from '@/lib/carriers/schema';

describe('absoluteImageUrl (carrier JSON-LD)', () => {
  it('keeps absolute URLs (CMS media URLs are absolute)', () => {
    expect(absoluteImageUrl('https://cdn.example.com/a.svg')).toBe('https://cdn.example.com/a.svg');
  });

  it('gives protocol-relative URLs https', () => {
    expect(absoluteImageUrl('//cdn.example.com/a.svg')).toBe('https://cdn.example.com/a.svg');
  });
});
