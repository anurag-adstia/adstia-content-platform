import { describe, expect, it } from 'vitest';

import { linkHref, linkTargetProps, safeHref } from '@/lib/content/links';
import { docPath, pagePath } from '@/lib/content/paths';

describe('pagePath', () => {
  it.each([
    ['/', '/'],
    ['/car-insurance/geico', '/car-insurance/geico'],
    ['/legal/terms/', '/legal/terms'],
    ['car-insurance', '/car-insurance'],
    ['', null],
    ['  ', null],
    [null, null],
    [undefined, null],
  ])('%j → %j', (input, expected) => {
    expect(pagePath(input)).toBe(expected);
  });
});

describe('docPath', () => {
  it("uses the populated document's path", () => {
    expect(docPath({ id: 1, path: '/about' })).toBe('/about');
  });
  it('is null for an unpopulated relationship (just an id)', () => {
    expect(docPath(7)).toBeNull();
    expect(docPath(null)).toBeNull();
  });
});

describe('linkHref', () => {
  const ref = (path: string) => ({ relationTo: 'pages', value: { id: 1, path } });

  it('returns # when there is no usable target', () => {
    expect(linkHref(null)).toBe('#');
    expect(linkHref({})).toBe('#');
    expect(linkHref({ type: 'custom', url: '  ' })).toBe('#');
    expect(linkHref({ type: 'reference', reference: { relationTo: 'pages', value: 3 } })).toBe('#');
  });

  it('resolves custom URLs and page references', () => {
    expect(linkHref({ type: 'custom', url: 'https://example.com' })).toBe('https://example.com');
    expect(linkHref({ type: 'reference', reference: ref('/car-insurance') })).toBe(
      '/car-insurance',
    );
  });

  it('links the homepage to /', () => {
    expect(linkHref({ type: 'reference', reference: ref('/') })).toBe('/');
  });

  it('appends the anchor, with or without a leading #', () => {
    expect(linkHref({ type: 'reference', reference: ref('/faq'), anchor: '#claims' })).toBe(
      '/faq#claims',
    );
    expect(linkHref({ type: 'custom', url: '/x', anchor: 'top' })).toBe('/x#top');
    expect(linkHref({ type: 'custom', anchor: 'top' })).toBe('#top');
  });
});

describe('linkTargetProps', () => {
  it('adds rel=noopener to new-tab links only', () => {
    expect(linkTargetProps(true)).toEqual({ target: '_blank', rel: 'noopener noreferrer' });
    expect(linkTargetProps(false)).toEqual({});
    expect(linkTargetProps(null)).toEqual({});
  });
});

describe('safeHref', () => {
  it('keeps web, mail, phone and relative addresses', () => {
    for (const url of ['https://a.com/x', 'http://a.com', 'mailto:a@b.co', 'tel:+18005550100']) {
      expect(safeHref(url)).toBe(url);
    }
    expect(safeHref(' /quote?src=fb ')).toBe('/quote?src=fb');
    expect(safeHref('#faq')).toBe('#faq');
  });

  it('drops script and data addresses, however they are written', () => {
    for (const url of [
      'javascript:alert(1)',
      ' JavaScript:alert(1)',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      '\u0001javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
    ]) {
      expect(safeHref(url)).toBeNull();
    }
    expect(safeHref('')).toBeNull();
    expect(linkHref({ type: 'custom', url: 'javascript:alert(1)' })).toBe('#');
  });
});
