import { describe, expect, it } from 'vitest';

import { listShape } from '@/studio/lib/clipboard';
import {
  blocksInside,
  contentsOf,
  librarySaved,
  savedFor,
  summaryOf,
  thingOfSaved,
  type SavedSectionRow,
} from '@/studio/lib/saved';
import { findField } from '@/studio/lib/selection';

import { schema } from '../fixtures/schema';

/** Saved sections (studio-admin.md §19.2, §19.3). */

const contentSections = findField(schema.pages, 'contentSections')!;
const group = {
  id: 'g',
  bgColor: 'light',
  blocks: [
    { id: 'a', blockType: 'tabs' },
    { id: 'b', blockType: 'tabs' },
    {
      id: 'c',
      blockType: 'pageSection',
      innerSection: [{ id: 'd', blockType: 'logoCarousel' }],
    },
  ],
};
const row = (over: Partial<SavedSectionRow>): SavedSectionRow => ({
  id: 1,
  name: 'X',
  kind: 'block',
  blockType: 'faq',
  listShape: null,
  listLabel: null,
  summary: '',
  savedBy: null,
  updatedAt: '2026-12-09T00:00:00.000Z',
  canDelete: false,
  ...over,
});

describe('what is inside', () => {
  it('counts the blocks inside, not the thing itself', () => {
    expect(Object.fromEntries(blocksInside(group))).toEqual({
      tabs: 2,
      pageSection: 1,
      logoCarousel: 1,
    });
    expect(blocksInside({ blockType: 'tabs' }).size).toBe(0);
  });

  it('lists the contents by label, most first', () => {
    expect(contentsOf(schema, group)).toBe('Tabs ×2, Logo carousel, Page section');
  });

  it('summarises a block or a row', () => {
    const shape = listShape(contentSections);
    expect(summaryOf(schema, { kind: 'row', row: group, shape, label: 'Section group' })).toBe(
      'Section group · 4 blocks inside',
    );
    expect(summaryOf(schema, { kind: 'block', block: { blockType: 'tabs' } })).toBe('Tabs');
    expect(
      summaryOf(schema, { kind: 'block', block: group.blocks[2] as { blockType: string } }),
    ).toBe('Page section · 1 block inside');
  });
});

describe('thingOfSaved', () => {
  it('turns stored data back into a block or row', () => {
    expect(thingOfSaved(row({}), { blockType: 'faq' })).toEqual({
      kind: 'block',
      block: { blockType: 'faq' },
    });
    expect(
      thingOfSaved(row({ kind: 'row', listShape: 's', listLabel: 'Section group' }), group),
    ).toEqual({ kind: 'row', row: group, shape: 's', label: 'Section group' });
  });

  it('refuses damaged data', () => {
    expect(thingOfSaved(row({}), { noType: true })).toBeNull();
    expect(thingOfSaved(row({}), null)).toBeNull();
    expect(thingOfSaved(row({ kind: 'row', listShape: null }), group)).toBeNull();
  });
});

describe('savedFor', () => {
  const saved = [
    row({ id: 1, name: 'Zeta FAQ', blockType: 'faq' }),
    row({ id: 2, name: 'Alpha FAQ', blockType: 'faq' }),
    row({ id: 3, name: 'Hero', blockType: 'homeHeroSection' }),
    row({ id: 4, name: 'Group', kind: 'row', blockType: null, listShape: 'shape-a' }),
  ];

  it('offers blocks the list accepts, by name', () => {
    const found = savedFor(saved, { type: 'blocks', blocks: ['faq'] });
    expect(found.map((each) => each.name)).toEqual(['Alpha FAQ', 'Zeta FAQ']);
    expect(savedFor(saved, { type: 'blocks', blocks: ['faq'] }, 'zet')).toHaveLength(1);
  });

  it('offers rows only to lists of their shape', () => {
    expect(savedFor(saved, { type: 'array', shape: 'shape-a' }).map((each) => each.id)).toEqual([
      4,
    ]);
    expect(savedFor(saved, { type: 'array', shape: 'shape-b' })).toEqual([]);
  });
});

describe('librarySaved', () => {
  it('says where each fits, and marks what can no longer be added', () => {
    const shape = listShape(contentSections);
    const rows = [
      row({ id: 1, blockType: 'tabs' }),
      row({ id: 2, blockType: 'removedBlock' }),
      row({ id: 3, kind: 'row', blockType: null, listShape: shape }),
      row({ id: 4, kind: 'row', blockType: null, listShape: 'old' }),
    ];
    const result = librarySaved(
      schema,
      rows,
      (id) => (id === 3 ? group : {}),
      () => ['Content sections › Blocks'],
      [{ label: 'Content sections (Section group)', shape }],
    );
    expect(result.map((each) => each.insertable)).toEqual([true, false, true, false]);
    expect(result[2]!.where).toEqual(['Content sections (Section group)']);
    expect(result[2]!.contents).toMatch(/Tabs ×2/);
  });
});
