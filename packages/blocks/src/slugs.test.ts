import { describe, expect, it } from 'vitest';
import {
  BLOCK_SLUGS,
  FULL_RICH_TEXT_BLOCK_SLUGS,
  LEAF_RICH_TEXT_BLOCK_SLUGS,
  MID_RICH_TEXT_BLOCK_SLUGS,
} from './slugs.js';

/** Blocks whose own rich text can embed further blocks. */
const BLOCKS_WITH_BLOCK_RICH_TEXT = [
  'accordian',
  'cardsWrapper',
  'tabs',
  'nestedContentSection',
  'contentSection',
  'pageSection',
];

describe('block slugs', () => {
  it('are unique', () => {
    expect(new Set(BLOCK_SLUGS).size).toBe(BLOCK_SLUGS.length);
  });

  it('nest rich-text tiers: LEAF ⊂ MID ⊂ FULL', () => {
    for (const slug of LEAF_RICH_TEXT_BLOCK_SLUGS)
      expect(MID_RICH_TEXT_BLOCK_SLUGS).toContain(slug);
    for (const slug of MID_RICH_TEXT_BLOCK_SLUGS)
      expect(FULL_RICH_TEXT_BLOCK_SLUGS).toContain(slug);
  });

  it('keep leaf rich text free of blocks that embed blocks (Lexical cannot handle cycles)', () => {
    for (const slug of BLOCKS_WITH_BLOCK_RICH_TEXT)
      expect(LEAF_RICH_TEXT_BLOCK_SLUGS).not.toContain(slug);
  });
});
