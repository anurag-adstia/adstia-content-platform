import { describe, expect, it } from 'vitest';

import { linkDestination, pagePathOf } from './links';

const preview = { previewOrigin: 'http://localhost:3000', siteDomain: 'affordableplans.net' };

describe('linkDestination', () => {
  it('opens paths on the site in the editor, and offers them on the preview server', () => {
    expect(linkDestination('/car-insurance/gap/?x=1#cost', preview)).toEqual({
      kind: 'site',
      path: '/car-insurance/gap',
      url: 'http://localhost:3000/car-insurance/gap/?x=1#cost',
    });
  });

  it('treats absolute links to the site’s own domain, with or without www, as the site', () => {
    for (const href of [
      'https://affordableplans.net/car-insurance',
      'https://www.affordableplans.net/car-insurance',
      'http://localhost:3000/car-insurance',
    ]) {
      expect(linkDestination(href, preview)).toMatchObject({
        kind: 'site',
        path: '/car-insurance',
        url: 'http://localhost:3000/car-insurance',
      });
    }
  });

  it('sends other sites to a new tab, as they are', () => {
    expect(linkDestination('https://www.geico.com/auto/', preview)).toEqual({
      kind: 'external',
      url: 'https://www.geico.com/auto/',
    });
    expect(linkDestination('https://affordableplans.net.evil.example/', preview)).toMatchObject({
      kind: 'external',
    });
    expect(linkDestination('/x', { ...preview, siteDomain: null })).toMatchObject({ kind: 'site' });
  });

  it('opens the site’s files (File block Preview and Download) in a new tab', () => {
    expect(linkDestination('/files/91/view', preview)).toEqual({
      kind: 'file',
      url: `${preview.previewOrigin}/files/91/view`,
    });
    expect(linkDestination('/files/91/Plan%20Guide.pdf?download=1', preview)).toEqual({
      kind: 'file',
      url: `${preview.previewOrigin}/files/91/Plan%20Guide.pdf?download=1`,
    });
  });

  it('opens nothing that is not http(s)', () => {
    expect(linkDestination('javascript:alert(1)', preview)).toBeNull();
    expect(linkDestination('mailto:a@b.example', preview)).toBeNull();
  });
});

describe('pagePathOf', () => {
  it('matches the paths pages store', () => {
    expect(pagePathOf('/')).toBe('/');
    expect(pagePathOf('//')).toBe('/');
    expect(pagePathOf('/a/b/')).toBe('/a/b');
    expect(pagePathOf('/caf%C3%A9')).toBe('/café');
    expect(pagePathOf('/bad%E0')).toBe('/bad%E0');
  });
});
