import { describe, expect, it } from 'vitest';

import {
  assetQueryOf,
  assetRowOf,
  assetsHref,
  assetsWhere,
  formatBytes,
} from '@/studio/lib/assets';

describe('Assets screen', () => {
  it('reads search and type from the address, ignoring unknown types', () => {
    expect(assetQueryOf({ q: ' logo ', type: 'image' })).toEqual({ q: 'logo', type: 'image' });
    expect(assetQueryOf({ q: '', type: 'video' })).toEqual({ q: null, type: null });
    expect(assetQueryOf({ q: ['a', 'b'] })).toEqual({ q: 'a', type: null });
  });

  it('writes the address back', () => {
    expect(assetsHref('/x/assets', { q: 'geico logo', type: 'pdf' })).toBe(
      '/x/assets?q=geico+logo&type=pdf',
    );
    expect(assetsHref('/x/assets', { q: null, type: null })).toBe('/x/assets');
  });

  it('queries one site, by file name, alt text or title, and by type', () => {
    expect(assetsWhere(3, { q: 'logo', type: 'image' })).toEqual({
      and: [
        { site: { equals: 3 } },
        {
          or: [
            { filename: { like: 'logo' } },
            { alt: { like: 'logo' } },
            { title: { like: 'logo' } },
          ],
        },
        { mimeType: { like: 'image/' } },
      ],
    });
    expect(assetsWhere(3, { q: null, type: 'pdf' })).toEqual({
      and: [{ site: { equals: 3 } }, { mimeType: { equals: 'application/pdf' } }],
    });
  });

  it('shapes rows and sizes', () => {
    expect(assetRowOf({ id: 7, filename: '', alt: '', width: 10 })).toMatchObject({
      id: 7,
      filename: 'File #7',
      alt: null,
      width: 10,
      height: null,
    });
    expect([
      formatBytes(null),
      formatBytes(512),
      formatBytes(250_000),
      formatBytes(3_500_000),
    ]).toEqual(['—', '512 B', '244 KB', '3.3 MB']);
  });
});
