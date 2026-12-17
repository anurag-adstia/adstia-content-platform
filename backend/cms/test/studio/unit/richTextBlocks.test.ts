import { describe, expect, it } from 'vitest';

import {
  duplicateTextBlock,
  moveTextBlock,
  removeTextBlock,
  restoreTextBlock,
  textBlockIndex,
} from '@/studio/lib/richtext/blocks';
import { getIn } from '@/studio/lib/values';

import { block, paragraph, root, text } from '../fixtures/richText';
import { schema } from '../fixtures/schema';

const value = () =>
  root(
    paragraph(text('Intro')),
    block({ id: 'b1', blockType: 'logoCarousel', vertical: 'auto' }),
    paragraph(text('Middle')),
    block({
      id: 'b2',
      blockType: 'tabs',
      items: [
        { id: 't0', label: 'One', content: root(block({ id: 'deep', blockType: 'logoCarousel' })) },
      ],
    }),
  );

/** "P:Intro", "B:b1"… for the top-level nodes. */
const outline = (v: unknown) =>
  (getIn(v, 'root.children') as unknown[]).map((_, index) =>
    getIn(v, `root.children.${index}.type`) === 'block'
      ? `B:${String(getIn(v, `root.children.${index}.fields.id`))}`
      : `P:${String(getIn(v, `root.children.${index}.children.0.text`))}`,
  );

describe('blocks in text', () => {
  it('finds a block among the top-level nodes', () => {
    expect(textBlockIndex(value(), 'b2')).toBe(3);
    expect(textBlockIndex(value(), 'deep')).toBe(-1);
    expect(textBlockIndex({ not: 'text' }, 'b1')).toBe(-1);
  });

  it('moves past the neighbouring node, not beyond the ends', () => {
    expect(outline(moveTextBlock(value(), 'b1', -1))).toEqual([
      'B:b1',
      'P:Intro',
      'P:Middle',
      'B:b2',
    ]);
    expect(outline(moveTextBlock(value(), 'b1', 1))).toEqual([
      'P:Intro',
      'P:Middle',
      'B:b1',
      'B:b2',
    ]);
    expect(moveTextBlock(value(), 'b2', 1)).toBeNull();
    expect(moveTextBlock(value(), 'missing', 1)).toBeNull();
  });

  it('duplicates with fresh ids throughout, right after the original', () => {
    const result = duplicateTextBlock(schema, value(), 'b2')!;
    expect(outline(result.value)).toEqual([
      'P:Intro',
      'B:b1',
      'P:Middle',
      'B:b2',
      `B:${result.id}`,
    ]);
    const copy = getIn(result.value, 'root.children.4.fields');
    expect(getIn(copy, 'items.0.id')).not.toBe('t0');
    expect(getIn(copy, 'items.0.content.root.children.0.fields.id')).not.toBe('deep');
    expect(getIn(copy, 'items.0.label')).toBe('One');
  });

  it('removes and puts back in the same place', () => {
    const removed = removeTextBlock(value(), 'b1')!;
    expect(outline(removed.value)).toEqual(['P:Intro', 'P:Middle', 'B:b2']);
    expect(removed.index).toBe(1);
    expect(outline(restoreTextBlock(removed.value, removed.index, removed.node))).toEqual(
      outline(value()),
    );
    // The text got shorter meanwhile: back at the end.
    expect(outline(restoreTextBlock(root(paragraph(text('Only'))), 5, removed.node))).toEqual([
      'P:Only',
      'B:b1',
    ]);
  });

  it('puts back after its old neighbour when the text changed, and never twice', () => {
    const removed = removeTextBlock(value(), 'b1')!;
    // A paragraph typed at the top meanwhile: the block still goes after "Intro".
    const edited = root(
      paragraph(text('New')),
      paragraph(text('Intro')),
      paragraph(text('Middle')),
      block({ id: 'b2', blockType: 'cta' }),
    );
    expect(outline(restoreTextBlock(edited, removed.index, removed.node, removed.before))).toEqual([
      'P:New',
      'P:Intro',
      'B:b1',
      'P:Middle',
      'B:b2',
    ]);
    // ⌘Z in the text brought it back already: not a second copy.
    const back = restoreTextBlock(value(), removed.index, removed.node, removed.before);
    expect(outline(back)).toEqual(outline(value()));
  });

  it('leaves the original value alone', () => {
    const original = value();
    const before = JSON.stringify(original);
    moveTextBlock(original, 'b1', 1);
    duplicateTextBlock(schema, original, 'b2');
    removeTextBlock(original, 'b1');
    expect(JSON.stringify(original)).toBe(before);
  });
});
