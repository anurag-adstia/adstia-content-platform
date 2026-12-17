import { describe, expect, it } from 'vitest';

import { previewUrl } from '@/studio/lib/preview';

const site = { domains: [{ domain: 'www.example.com' }, { domain: 'example.com' }] };

describe('previewUrl', () => {
  it("opens the page on its site's primary domain, with the token", () => {
    expect(previewUrl({ webUrl: undefined, site, path: '/car-insurance', token: 'a.b' })).toBe(
      'https://www.example.com/car-insurance?studio-preview=a.b',
    );
  });

  it('uses WEB_URL instead when it is set', () => {
    expect(previewUrl({ webUrl: 'http://localhost:3000', site, path: '/x', token: 't' })).toBe(
      'http://localhost:3000/x?studio-preview=t',
    );
  });

  it('opens pages without a path at the root, and only on the site', () => {
    expect(previewUrl({ webUrl: undefined, site, path: null, token: 't' })).toBe(
      'https://www.example.com/?studio-preview=t',
    );
    // A path that is a full address must not take the preview to another site.
    expect(
      previewUrl({ webUrl: undefined, site, path: '//evil.example/x', token: 't' })?.startsWith(
        'https://www.example.com/',
      ),
    ).toBe(true);
  });

  it('cannot preview a site without a domain', () => {
    expect(previewUrl({ webUrl: undefined, site: { domains: [] }, path: '/', token: 't' })).toBe(
      null,
    );
    expect(previewUrl({ webUrl: undefined, site: null, path: '/', token: 't' })).toBe(null);
  });
});
