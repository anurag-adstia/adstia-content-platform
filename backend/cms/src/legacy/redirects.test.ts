import { describe, expect, it } from 'vitest';

import { normalizeRedirectFrom } from '../lib/paths';
import { LEGACY_REDIRECTS } from './redirects';

describe('LEGACY_REDIRECTS', () => {
  it('are valid redirects: normalized, one per path, each to another path', () => {
    const froms = LEGACY_REDIRECTS.map((r) => r.from);
    expect(new Set(froms).size).toBe(froms.length);
    for (const { from, to } of LEGACY_REDIRECTS) {
      expect(normalizeRedirectFrom(from)).toBe(from);
      expect(to).toMatch(/^\//);
      expect(to).not.toBe(from);
      // No chains: a target is never itself redirected.
      expect(froms).not.toContain(to);
    }
  });
});
