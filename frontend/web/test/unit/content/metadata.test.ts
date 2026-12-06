import { describe, expect, it } from 'vitest';

import { buildPageMetadata } from '@/lib/content/metadata';
import { asMedia, mediaAlt, mediaUrl } from '@/lib/content/media';

const opts = {
  siteName: 'Affordable Plans',
  origin: 'https://affordableplans.net',
  canonical: 'https://affordableplans.net/x',
};

describe('media helpers', () => {
  it('treat an unpopulated upload (an id) as empty', () => {
    expect(asMedia(5)).toBeNull();
    expect(mediaUrl(5)).toBe('');
    expect(mediaAlt(null)).toBe('');
  });
  it('read a populated upload', () => {
    const media = { url: '/media/a.png', alt: 'A' };
    expect(mediaUrl(media)).toBe('/media/a.png');
    expect(mediaAlt(media)).toBe('A');
  });
});

describe('buildPageMetadata', () => {
  it('prefers the meta title and description, with the old fallbacks', () => {
    const meta = buildPageMetadata(
      { name: 'Terms', metaTitle: 'Terms of Use', metaDescription: 'D' },
      opts,
    );
    expect(meta.title).toBe('Terms of Use');
    expect(meta.description).toBe('D');

    const fallback = buildPageMetadata({ name: 'Terms' }, opts);
    expect(fallback.title).toBe('Terms');
    expect(fallback.description).toBe('Find affordable plans for your needs');
    expect(fallback.alternates?.canonical).toBe(opts.canonical);
    expect(fallback.robots).toEqual({ index: true, follow: true });
  });

  it('sets noindex/nofollow when the page is hidden from search', () => {
    expect(buildPageMetadata({ name: 'x', preventIndex: true }, opts).robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it("proxies a raster SEO image through the site's host", () => {
    const meta = buildPageMetadata(
      { name: 'x', seoImage: { url: 'https://cdn.example.com/a.png', alt: 'Alt' } },
      opts,
    );
    const url = `https://affordableplans.net/api/proxy-image?url=${encodeURIComponent('https://cdn.example.com/a.png')}`;
    expect(meta.openGraph?.images).toEqual([{ url, alt: 'Alt' }]);
    expect(meta.twitter?.images).toEqual([url]);
  });

  it('does not prefix an already absolute image URL with the host (SVGs)', () => {
    const meta = buildPageMetadata(
      { name: 'x', seoImage: { url: 'https://cdn.example.com/a.svg' } },
      opts,
    );
    expect(meta.twitter?.images).toEqual(['https://cdn.example.com/a.svg']);
  });

  it("keeps the site's default share image when the page has none", () => {
    const meta = buildPageMetadata({ name: 'x', seoImage: 3 }, opts);
    expect(meta.openGraph?.images).toEqual([
      expect.objectContaining({ url: 'https://affordableplans.net/og-image.jpg' }),
    ]);
  });
});
