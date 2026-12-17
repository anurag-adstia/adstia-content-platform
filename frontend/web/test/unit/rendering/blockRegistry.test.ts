import { BLOCK_SLUGS } from '@adstia/blocks';
import { describe, expect, it } from 'vitest';

import { blockRegistry } from '@/components/blocks/registry';

/**
 * Every CMS block needs a renderer, and every renderer a CMS block (design §6). The registry's
 * type checks the same against the generated types; this also catches a stale types package.
 */
describe('block registry', () => {
  const slugs = new Set<string>(BLOCK_SLUGS);

  it('has no renderers for unknown blocks', () => {
    const unknown = Object.keys(blockRegistry).filter((slug) => !slugs.has(slug));
    expect(unknown).toEqual([]);
  });

  it('has a renderer for every block', () => {
    const missing = [...slugs].filter((slug) => !(slug in blockRegistry)).sort();
    expect(missing).toEqual([]);
  });
});
