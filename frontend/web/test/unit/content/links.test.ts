import { describe, expect, it } from 'vitest';

import { linkHref, linkTargetProps } from '@/lib/content/links';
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
