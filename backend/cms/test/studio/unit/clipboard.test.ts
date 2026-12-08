import { describe, expect, it } from 'vitest';

import { parseCopied, pasteProblem, type CopiedBlock } from '@/studio/lib/clipboard';
import { findField } from '@/studio/lib/selection';

import { schema } from '../fixtures/schema';

/** Copy and paste blocks between pages (studio-admin.md §18). */

const sections = findField(schema.pages, 'sections')!;
const copied = (blockType: string, siteId = 1): CopiedBlock => ({
  v: 1,
  siteId,
  block: { id: 'a'.repeat(24), blockType },
  from: 'Accident Forgiveness',
  at: 1,
});

describe('parseCopied', () => {
  it('reads back a copied block', () => {
    const entry = copied('pageSection');
    expect(parseCopied(JSON.stringify(entry))).toEqual(entry);
  });

  it('treats anything else as nothing copied', () => {
    for (const raw of [
      null,
      '',
      'not json',
      '{}',
      '[]',
      JSON.stringify({ ...copied('x'), v: 2 }),
    ]) {
      expect(parseCopied(raw)).toBeNull();
    }
    expect(
      parseCopied(JSON.stringify({ ...copied('pageSection'), block: { id: 'x' } })),
    ).toBeNull();
  });
});

describe('pasteProblem', () => {
  const place = { siteId: 1, list: sections, length: 0 };

  it('allows a block where its type is allowed, on its own site', () => {
    expect(pasteProblem(schema, copied('pageSection'), place)).toBeNull();
  });

  it('says why it cannot paste', () => {
    expect(pasteProblem(schema, null, place)).toMatch(/Nothing copied/);
    expect(pasteProblem(schema, copied('noSuchBlock'), place)).toMatch(/no longer exists/);
    expect(pasteProblem(schema, copied('pageSection', 2), place)).toMatch(/another site/);
    const notAllowed = Object.keys(schema.blocks).find((slug) => !sections.blocks?.includes(slug))!;
    expect(pasteProblem(schema, copied(notAllowed), place)).toMatch(/cannot go here/);
  });

  it('respects the most rows a list may hold', () => {
    const full = { ...place, list: { ...sections, maxRows: 2 }, length: 2 };
    expect(pasteProblem(schema, copied('pageSection'), full)).toMatch(/At most 2 rows/);
  });
});
