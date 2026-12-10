import { describe, expect, it } from 'vitest';

import { embeddedBlocks, richTextExcerpt, rowSummary } from '@/studio/lib/display';

import { homeDoc, schema } from '../fixtures/schema';

describe('rich text', () => {
  const content = homeDoc().sections[1]!.innerSection![1]!.items![0]!.content;

  it('gives a short plain-text excerpt', () => {
    expect(richTextExcerpt(content)).toBe('Before the block. After.');
    expect(richTextExcerpt(content, 10)).toBe('Before th…');
    expect(richTextExcerpt(null)).toBe('');
  });

  it('lists embedded blocks', () => {
    expect(embeddedBlocks(content).map(({ id, blockType }) => [id, blockType])).toEqual([
      ['emb', 'logoCarousel'],
    ]);
  });
});

describe('rowSummary', () => {
  it('uses the first text, looking through layout fields', () => {
    expect(rowSummary(schema.blocks.pageSection!.fields, { title: '  Why us ' })).toBe('Why us');
    expect(rowSummary(schema.blocks.logoCarousel!.fields, { vertical: 'auto' })).toBeNull();
  });
});
