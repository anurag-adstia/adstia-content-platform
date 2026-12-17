import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import {
  fitProblem,
  listShape,
  parseCopied,
  pasteProblem,
  type CopiedBlock,
} from '@/studio/lib/clipboard';
import { findField } from '@/studio/lib/selection';

import { schema } from '../fixtures/schema';

/** Copy and paste between pages (studio-admin.md §18, §19.1). */

const sections = findField(schema.pages, 'sections')!;
const contentSections = findField(schema.pages, 'contentSections')!;
const block = (blockType: string, siteId = 1): CopiedBlock => ({
  v: 2,
  kind: 'block',
  siteId,
  block: { id: 'a'.repeat(24), blockType },
  from: 'Accident Forgiveness',
  at: 1,
});
const row = (shape = listShape(contentSections), siteId = 1): CopiedBlock => ({
  v: 2,
  kind: 'row',
  siteId,
  row: { id: 'b'.repeat(24), contentSection: [] },
  shape,
  label: 'Section group',
  from: 'Accident Forgiveness',
  at: 1,
});

describe('parseCopied', () => {
  it('reads back a copied block or row', () => {
    for (const entry of [block('pageSection'), row()]) {
      expect(parseCopied(JSON.stringify(entry))).toEqual(entry);
    }
  });

  it('still reads a block copied before rows could be (version 1)', () => {
    const old = { v: 1, siteId: 1, block: { blockType: 'faq' }, from: 'X', at: 2 };
    expect(parseCopied(JSON.stringify(old))).toEqual({
      v: 2,
      kind: 'block',
      siteId: 1,
      block: { blockType: 'faq' },
      from: 'X',
      at: 2,
    });
  });

  it('treats anything else as nothing copied', () => {
    for (const raw of [null, '', 'not json', '{}', '[]', JSON.stringify({ ...row(), v: 3 })]) {
      expect(parseCopied(raw)).toBeNull();
    }
    expect(parseCopied(JSON.stringify({ ...block('faq'), block: { id: 'x' } }))).toBeNull();
    expect(parseCopied(JSON.stringify({ ...row(), shape: undefined }))).toBeNull();
  });
});

describe('listShape', () => {
  it('is the same for the same list and differs between lists', () => {
    expect(listShape(contentSections)).toBe(listShape(structuredClone(contentSections)));
    expect(listShape(contentSections)).not.toBe(listShape(sections));
  });

  it('changes when a field inside changes', () => {
    const changed: StudioField = {
      ...contentSections,
      fields: [...(contentSections.fields ?? []), { name: 'extra', type: 'text' }],
    };
    expect(listShape(changed)).not.toBe(listShape(contentSections));
  });
});

describe('pasteProblem', () => {
  const place = { siteId: 1, list: sections, length: 0 };
  const rows = { siteId: 1, list: contentSections, length: 0 };

  it('allows a block where its type is allowed, and a row in a list of its shape', () => {
    expect(pasteProblem(schema, block('pageSection'), place)).toBeNull();
    expect(pasteProblem(schema, row(), rows)).toBeNull();
  });

  it('says why it cannot paste', () => {
    expect(pasteProblem(schema, null, place)).toMatch(/Nothing copied/);
    expect(pasteProblem(schema, block('noSuchBlock'), place)).toMatch(/no longer exists/);
    expect(pasteProblem(schema, block('pageSection', 2), place)).toMatch(/another site/);
    expect(pasteProblem(schema, row(undefined, 2), rows)).toMatch(/another site/);
    const notAllowed = Object.keys(schema.blocks).find((slug) => !sections.blocks?.includes(slug))!;
    expect(pasteProblem(schema, block(notAllowed), place)).toMatch(/cannot go here/);
    // A row is not a block, and a row only fits a list of its own shape.
    expect(pasteProblem(schema, row(), place)).toMatch(/Section group cannot go here/);
    expect(pasteProblem(schema, row('other'), rows)).toMatch(/cannot go here/);
    expect(pasteProblem(schema, block('pageSection'), rows)).toMatch(/cannot go here/);
  });

  it('respects the most rows a list may hold', () => {
    const full = { ...place, list: { ...sections, maxRows: 2 }, length: 2 };
    expect(pasteProblem(schema, block('pageSection'), full)).toMatch(/At most 2 rows/);
    expect(
      fitProblem(schema, row(), { list: { ...contentSections, maxRows: 1 }, length: 1 }),
    ).toMatch(/At most 1 row/);
  });
});
