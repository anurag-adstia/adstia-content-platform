import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { inLayoutStyle, layoutStyleSummary, partFields } from '@/studio/lib/layoutStyle';

const select = (name: string, label: string, options: string[]): StudioField => ({
  type: 'select',
  name,
  label,
  appearance: 'buttons',
  options: options.map((value) => ({
    value,
    label: value.charAt(0).toUpperCase() + value.slice(1),
  })),
});

const layout: StudioField = {
  type: 'collapsible',
  label: 'Layout',
  section: 'layoutStyle',
  fields: [
    {
      type: 'row',
      fields: [select('cardGrid', 'Columns', ['auto', '1']), select('gap', 'Gap', ['large'])],
    },
  ],
};
const style: StudioField = {
  type: 'group',
  name: 'style',
  label: 'Style',
  section: 'layoutStyle',
  fields: [
    { type: 'row', fields: [select('hideOn', 'Hide on', ['phone'])] },
    { type: 'row', fields: [{ type: 'text', name: 'anchor', label: 'Anchor id' }] },
  ],
};

describe('the Layout & style section (studio-admin.md §27)', () => {
  it('finds its parts and opens up their rows', () => {
    expect(
      [layout, style, { type: 'text', name: 'title' } as StudioField].map(inLayoutStyle),
    ).toEqual([true, true, false]);
    const data = { cardGrid: 'auto', style: { hideOn: 'phone' } };
    expect(partFields(layout, data).fields.map((field) => field.name)).toEqual(['cardGrid', 'gap']);
    expect(partFields(layout, data).data).toBe(data);
    expect(partFields(style, data).data).toEqual({ hideOn: 'phone' });
    expect(partFields(style, { style: null }).data).toEqual({});
  });

  it('sums up what is set for its header', () => {
    expect(layoutStyleSummary([layout, style], {})).toBe('');
    expect(
      layoutStyleSummary([layout, style], {
        cardGrid: 'auto',
        gap: null,
        style: { hideOn: 'phone', anchor: ' #compare ' },
      }),
    ).toBe('Columns Auto · Hide on Phone · #compare');
  });
});
