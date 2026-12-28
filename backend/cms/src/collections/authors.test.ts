import { describe, expect, it } from 'vitest';

import { Authors, validateWebAddress } from './Authors';

describe("an author's employer (Works for)", () => {
  it('accepts empty or a full http(s) web address only', () => {
    expect(validateWebAddress(undefined)).toBe(true);
    expect(validateWebAddress('  ')).toBe(true);
    expect(validateWebAddress('https://www.iii.org')).toBe(true);
    expect(validateWebAddress('http://example.com/about')).toBe(true);
    expect(validateWebAddress('iii.org')).toMatch(/full web address/);
    expect(validateWebAddress('javascript:alert(1)')).toMatch(/full web address/);
  });

  it('is two optional fields on the profile', () => {
    const names = JSON.stringify(Authors.fields);
    expect(names).toContain('"name":"worksForName"');
    expect(names).toContain('"name":"worksForUrl"');
  });
});
