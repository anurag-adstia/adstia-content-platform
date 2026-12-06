import { describe, expect, it } from 'vitest';
import {
  joinPath,
  normalizeRedirectFrom,
  normalizeSegment,
  rebasePath,
  slugify,
  validateSlug,
} from './paths';

describe('paths', () => {
  it('slugifies names', () => {
    expect(slugify("Gap Insurance: What's Covered?")).toBe('gap-insurance-whats-covered');
    expect(slugify('Café  Crème')).toBe('cafe-creme');
    expect(slugify('***')).toBeNull();
  });

  it('normalizes segments', () => {
    expect(normalizeSegment(' /geico/ ')).toBe('geico');
    expect(normalizeSegment('')).toBeNull();
    expect(normalizeSegment(42)).toBeNull();
  });

  it('rejects slugs with spaces or slashes', () => {
    expect(validateSlug('geico')).toBe(true);
    expect(validateSlug('car/geico')).toMatch(/one URL segment/);
    expect(validateSlug('my page')).toMatch(/one URL segment/);
  });

  it('joins folder paths and slugs', () => {
    expect(joinPath(null, 'about')).toBe('/about');
    expect(joinPath('', 'about')).toBe('/about');
    expect(joinPath('/', 'about')).toBe('/about');
    expect(joinPath('/car-insurance/companies', 'geico')).toBe('/car-insurance/companies/geico');
  });

  it('rebases paths under a moved folder only', () => {
    expect(rebasePath('/car/geico', '/car', '/auto')).toBe('/auto/geico');
    expect(rebasePath('/car', '/car', '/auto')).toBe('/auto');
    expect(rebasePath('/carriers/geico', '/car', '/auto')).toBeNull();
  });

  it('normalizes redirect sources', () => {
    expect(normalizeRedirectFrom('old-page/')).toBe('/old-page');
    expect(normalizeRedirectFrom('/a/b?x=1#top')).toBe('/a/b');
    expect(normalizeRedirectFrom('https://example.com/a')).toBeNull();
    expect(normalizeRedirectFrom('//evil.com')).toBeNull();
    expect(normalizeRedirectFrom('/')).toBe('/');
  });
});
