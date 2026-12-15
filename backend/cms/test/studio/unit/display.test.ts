import type { StudioField } from '@adstia/sdk';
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

  it('names a content section by its heading, not its anchor, and marks the listed ones', () => {
    const fields = [
      {
        type: 'row',
        fields: [
          { name: 'anchor', type: 'text' },
          { name: 'includeTableContent', type: 'checkbox' },
        ],
      },
      { name: 'content', type: 'richText' },
    ] as unknown as StudioField[];
    const text = (...children: object[]) => ({ root: { type: 'root', children } });
    const h2 = {
      type: 'heading',
      tag: 'h2',
      children: [{ type: 'text', text: 'Which states require PIP?' }],
    };
    const p = { type: 'paragraph', children: [{ type: 'text', text: 'PIP rules vary.' }] };
    expect(
      rowSummary(fields, {
        blockType: 'contentSection',
        anchor: 'TOC3',
        includeTableContent: true,
        content: text(h2, p),
      }),
    ).toBe('Contents · Which states require PIP?');
    expect(rowSummary(fields, { anchor: 'TOC3', content: text(p) })).toBe('PIP rules vary.');
    // ticked but with no H2: not in the table of contents, so not marked
    const h3 = { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Quick Answer' }] };
    expect(
      rowSummary(fields, {
        blockType: 'contentSection',
        includeTableContent: true,
        content: text(h3, p),
      }),
    ).toBe('Quick Answer');
    // the entry is the H2, even after another heading
    expect(
      rowSummary(fields, {
        blockType: 'contentSection',
        includeTableContent: true,
        content: text(h3, h2),
      }),
    ).toBe('Contents · Which states require PIP?');
    // a section nested in text is never listed by the website
    expect(
      rowSummary(fields, {
        blockType: 'nestedContentSection',
        includeTableContent: true,
        content: text(h2),
      }),
    ).toBe('Which states require PIP?');
    expect(rowSummary(fields, { anchor: 'TOC3', content: null })).toBe('TOC3');
    expect(rowSummary(fields, {})).toBeNull();
  });
});
