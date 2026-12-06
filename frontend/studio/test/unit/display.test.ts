import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import {
  displayValue,
  embeddedBlocks,
  relationLabel,
  richTextExcerpt,
  rowSummary,
} from '@/lib/display';

import { homeDoc, schema } from '../fixtures/schema';

const field = (extra: Partial<StudioField>): StudioField => ({ type: 'text', name: 'x', ...extra });

describe('displayValue', () => {
  it('shows option labels, yes/no, dates in UTC and empty values as null', () => {
    const select = field({ type: 'select', options: [{ label: 'Home', value: 'home' }] });
    expect(displayValue(select, 'home')).toBe('Home');
    expect(displayValue(select, 'other')).toBe('other');
    expect(displayValue(field({ type: 'checkbox' }), undefined)).toBe('No');
    expect(displayValue(field({ type: 'date' }), '2026-01-02T15:04:00.000Z')).toBe(
      'Jan 2, 2026, 3:04 PM UTC',
    );
    expect(
      displayValue(
        field({ type: 'date', pickerAppearance: 'dayOnly' }),
        '2026-01-02T15:04:00.000Z',
      ),
    ).toBe('Jan 2, 2026');
    expect(displayValue(field({}), '')).toBeNull();
    expect(displayValue(field({ hasMany: true }), [])).toBeNull();
  });

  it('names related documents, populated or not', () => {
    expect(relationLabel({ id: 3, name: 'Jane' })).toBe('Jane');
    expect(relationLabel(4)).toBe('#4');
    expect(relationLabel({ relationTo: 'pages', value: { id: 2, name: 'About' } })).toBe(
      'About (pages)',
    );
    expect(
      displayValue(field({ type: 'relationship', hasMany: true }), [{ id: 1, email: 'a@b' }, 2]),
    ).toBe('a@b, #2');
  });
});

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
