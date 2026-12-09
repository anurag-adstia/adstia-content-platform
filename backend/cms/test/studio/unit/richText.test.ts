import { describe, expect, it } from 'vitest';

import {
  collectRichText,
  firstDifference,
  normalizeRichText,
  roundTrip,
  roundTripDifference,
  type Normalization,
} from '@/studio/lib/richtext/serialize';

import { block, CLEAN, MIGRATED, paragraph, root, text } from '../fixtures/richText';

describe('the rich-text round-trip', () => {
  it('writes back every shape of the content key for key', () => {
    expect(firstDifference(CLEAN, roundTrip(CLEAN))).toBeNull();
    expect(roundTrip(CLEAN)).toEqual(CLEAN);
  });

  it('counts what Lexical normalizes in migrated shapes, and nothing else differs', () => {
    expect(firstDifference(MIGRATED, roundTrip(MIGRATED))).not.toBeNull();
    const seen = new Map<Normalization, number>();
    expect(roundTripDifference(MIGRATED, seen)).toBeNull();
    expect(Object.fromEntries(seen)).toMatchObject({
      mergedText: 1,
      listItemParagraph: 1,
      mergedLists: 1,
      listItemValue: 1,
    });
  });

  it('refuses a node it does not know instead of dropping it', () => {
    const unknown = root(paragraph(text('x')), { type: 'collapsible', version: 1, children: [] });
    expect(() => roundTrip(unknown)).toThrow();
    expect(roundTripDifference(unknown)).toMatch(/^cannot be loaded/);
  });

  it('reports a real change', () => {
    const changed = structuredClone(CLEAN);
    (changed.root.children[0] as { tag: string }).tag = 'h3';
    expect(firstDifference(CLEAN, changed)).toBe('.root.children.0.tag: "h2" ≠ "h3"');
    // Normalizing never hides a change of text.
    const edited = root(paragraph(text('a')));
    expect(
      firstDifference(normalizeRichText(edited), normalizeRichText(root(paragraph(text('b'))))),
    ).not.toBeNull();
  });
});

describe('collectRichText', () => {
  it('finds rich text in fields, rows and blocks embedded in text', () => {
    const doc = {
      id: 5,
      content: root(
        paragraph(text('top')),
        block({ id: 'b1', blockType: 'faq', items: [{ answer: root(paragraph(text('deep'))) }] }),
      ),
      sections: [{ body: root(paragraph(text('row'))) }],
      title: 'not rich text',
    };
    expect(collectRichText(doc, 'pages/5').map((found) => found.where)).toEqual([
      'pages/5.content',
      'pages/5.content#b1.items.0.answer',
      'pages/5.sections.0.body',
    ]);
  });
});
