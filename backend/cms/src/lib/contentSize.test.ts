import { describe, expect, it } from 'vitest';

import { contentSizeOf, formatBytes } from './contentSize';

describe('contentSizeOf', () => {
  it('counts UTF-8 bytes of the content, leaving bookkeeping out', () => {
    const content = { name: 'é', blocks: [{ id: 'a', text: 'hi' }] };
    const withBookkeeping = { ...content, id: 7, createdAt: 'x', updatedAt: 'y', contentSize: 99 };
    expect(contentSizeOf(withBookkeeping)).toBe(contentSizeOf(content));
    expect(contentSizeOf({ name: 'é' })).toBe('{"name":"é"}'.length + 1);
  });
});

describe('formatBytes', () => {
  it.each([
    [null, '—'],
    [undefined, '—'],
    [0, '0 B'],
    [850, '850 B'],
    [1024, '1 KB'],
    [2400, '2.3 KB'],
    [18_432, '18 KB'],
    [149_007, '146 KB'],
    [1_250_000, '1.2 MB'],
  ])('%s → %s', (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});
