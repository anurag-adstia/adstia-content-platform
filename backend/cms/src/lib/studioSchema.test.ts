/* eslint-disable @typescript-eslint/no-explicit-any -- walks raw field configs */
import { describe, expect, it } from 'vitest';

import { serializeFields, StudioSchemaError } from './studioSchema';
import { showWhen } from './showWhen';

const noBlocks = () => {};

describe('serializeFields', () => {
  it('sends a declarative condition as its rule', () => {
    const [field] = serializeFields(
      [{ name: 'a', type: 'text', admin: { condition: showWhen({ field: 't', in: ['x'] }) } }],
      '',
      noBlocks,
    );
    expect(field).toMatchObject({ type: 'text', name: 'a', showWhen: { field: 't', in: ['x'] } });
  });

  it('refuses a condition written as a function', () => {
    expect(() =>
      serializeFields(
        [
          {
            name: 'layout',
            type: 'group',
            fields: [{ name: 'a', type: 'text', admin: { condition: () => true } }],
          },
        ],
        '',
        noBlocks,
      ),
    ).toThrow(
      new StudioSchemaError('layout.a', 'condition is a function; build it with showWhen()'),
    );
  });

  it('refuses field types the studio cannot edit', () => {
    expect(() => serializeFields([{ name: 'j', type: 'json' }], '', noBlocks)).toThrow(
      'field type "json" has no studio editor',
    );
  });

  it('refuses a relationship filter written as a function', () => {
    expect(() =>
      serializeFields(
        [{ name: 'r', type: 'relationship', relationTo: 'pages', filterOptions: () => true }],
        '',
        noBlocks,
      ),
    ).toThrow('filterOptions must be a plain query');
  });

  it('describes options, rows and nested fields', () => {
    const [select, row] = serializeFields(
      [
        { name: 's', type: 'select', options: ['a', { label: 'B', value: 'b' }], hasMany: true },
        { type: 'row', fields: [{ name: 'n', type: 'number', min: 1, admin: { width: '50%' } }] },
      ],
      '',
      noBlocks,
    );
    expect(select).toEqual({
      type: 'select',
      name: 's',
      hasMany: true,
      options: [
        { label: 'a', value: 'a' },
        { label: 'B', value: 'b' },
      ],
    });
    expect(row).toEqual({
      type: 'row',
      fields: [{ type: 'number', name: 'n', min: 1, width: '50%' }],
    });
  });

  it('passes on the Layout & style hints (studio-admin.md §27)', async () => {
    const { listLayout } = await import('../fields/layout');
    const { blockStyle } = await import('../fields/style');
    const [layout, style] = serializeFields(
      [listLayout({ columnsDescription: '' }), blockStyle({ anchor: true })],
      '',
      noBlocks,
    );
    expect(layout).toMatchObject({ type: 'collapsible', section: 'layoutStyle' });
    expect(style).toMatchObject({ type: 'group', name: 'style', section: 'layoutStyle' });
    const selects = [layout, style]
      .flatMap((part) => part?.fields ?? [])
      .flatMap((row) => row.fields ?? [])
      .filter((field) => field.type === 'select');
    expect(selects.map((field) => [field.name, field.appearance, field.emptyLabel])).toEqual([
      ['cardGrid', 'buttons', undefined],
      ['gap', 'buttons', undefined],
      ['itemsAlign', 'buttons', undefined],
      ['spaceAbove', 'buttons', undefined],
      ['spaceBelow', 'buttons', undefined],
      ['hideOn', 'buttons', 'Never'],
    ]);
  });

  it('marks the chart colour fields as colour pickers', async () => {
    const { ChartBarHorizontal, ChartBarGrouped, ChartCircle } = await import('../blocks/charts');
    const colours: string[] = [];
    const walk = (fields: readonly StudioFieldLike[]) => {
      for (const field of fields) {
        if (field.appearance === 'color') colours.push(String(field.name));
        walk(field.fields ?? []);
      }
    };
    for (const block of [ChartBarHorizontal, ChartBarGrouped, ChartCircle]) {
      walk(serializeFields(block.fields, '', noBlocks));
    }
    expect(colours).toEqual(['color', 'seriesOneColor', 'seriesTwoColor', 'color']);
  });
});

type StudioFieldLike = { name?: string; appearance?: string; fields?: StudioFieldLike[] };

describe('relationship filters (raw configs, before the multi-tenant plugin wraps them)', () => {
  it('are all recorded for the studio with studioFilter()', async () => {
    const { Pages } = await import('../collections/Pages');
    const { blocks } = await import('../blocks');
    const missing: string[] = [];
    const walk = (fields: readonly unknown[], path: string) => {
      for (const raw of fields) {
        const field = raw as Record<string, any>;
        const here = field.name ? `${path}.${field.name}` : path;
        if (
          field.type === 'relationship' &&
          field.filterOptions &&
          typeof field.filterOptions !== 'function' &&
          field.custom?.studio?.filterOptions !== field.filterOptions
        ) {
          missing.push(here);
        }
        if (Array.isArray(field.fields)) walk(field.fields, here);
        if (Array.isArray(field.tabs)) for (const tab of field.tabs) walk(tab.fields, here);
        if (Array.isArray(field.blocks)) for (const block of field.blocks) walk(block.fields, here);
      }
    };
    walk(Pages.fields, 'pages');
    for (const block of blocks) walk(block.fields, `blocks.${block.slug}`);
    expect(missing).toEqual([]);
  });
});
