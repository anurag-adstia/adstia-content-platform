import { describe, expect, it } from 'vitest';

import { toQueryString } from './query.js';

describe('toQueryString', () => {
  it('writes nested where clauses in bracket syntax', () => {
    const query = toQueryString({
      where: { and: [{ site: { equals: 1 } }, { path: { equals: '/a b' } }] },
      depth: 2,
      draft: undefined,
    });
    expect(decodeURIComponent(query)).toBe(
      'where[and][0][site][equals]=1&where[and][1][path][equals]=/a b&depth=2',
    );
  });

  it('indexes arrays and keeps booleans', () => {
    expect(
      decodeURIComponent(toQueryString({ where: { t: { in: ['x', 'y'] } }, pagination: false })),
    ).toBe('where[t][in][0]=x&where[t][in][1]=y&pagination=false');
  });
});
