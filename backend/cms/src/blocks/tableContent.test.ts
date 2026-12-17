import { describe, expect, it } from 'vitest';

import {
  downgradeTablesIn,
  emptyTable,
  inlineLinks,
  plainRichText,
  richTextPlain,
  richTextTableData,
  tableDataRichText,
  tableRichText,
  tableOnlyProblem,
  upgradeTablesIn,
} from './tableContent';

type Node = { type: string; children?: Node[]; [key: string]: unknown };
const rootChildren = (value: unknown) => (value as { root: Node }).root.children!;
const tableOf = (value: unknown) => rootChildren(value)[0]!;
const cellText = (cell: Node) => richTextPlain({ root: { type: 'root', children: [cell] } });

describe('inlineLinks', () => {
  it('finds [text](url) and bare addresses, safe targets only', () => {
    expect(inlineLinks('See [Aetna](/medicare/aetna) or https://cms.gov.')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', text: 'Aetna', href: '/medicare/aetna' },
      { kind: 'text', text: ' or ' },
      { kind: 'link', text: 'https://cms.gov', href: 'https://cms.gov' },
      { kind: 'text', text: '.' },
    ]);
    expect(inlineLinks('[x](javascript:alert(1))')).toEqual([
      { kind: 'text', text: '[x](javascript:alert(1))' },
    ]);
  });
});

describe('tableDataRichText', () => {
  const data = {
    thead: [{ value: 'Coverage' }, { value: 'Minimum' }],
    tbody: [
      { body: [{ value: 'Liability insurance' }, { value: '30/60/25' }] },
      { body: [{ value: 'See [rules](/texas/rules)' }] },
    ],
  };

  it('makes one table: a header row, then the rows, padded to a full grid', () => {
    const table = tableOf(tableDataRichText(data));
    expect(table.type).toBe('table');
    const rows = table.children!;
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.children!.length)).toEqual([2, 2, 2]);
    expect(rows[0]!.children!.map((cell) => cell.headerState)).toEqual([1, 1]);
    expect(rows[1]!.children!.map((cell) => cell.headerState)).toEqual([0, 0]);
    expect(rows.map((row) => row.children!.map(cellText))).toEqual([
      ['Coverage', 'Minimum'],
      ['Liability insurance', '30/60/25'],
      ['See [rules](/texas/rules)', ''],
    ]);
  });

  it('turns link syntax into link nodes', () => {
    const cell = tableOf(tableDataRichText(data)).children![2]!.children![0]!;
    const paragraph = cell.children![0]!;
    expect(paragraph.children!.map((node) => node.type)).toEqual(['text', 'link']);
    expect(paragraph.children![1]!.fields).toEqual({
      linkType: 'custom',
      url: '/texas/rules',
      newTab: false,
    });
  });

  it('keeps line breaks inside a cell', () => {
    const value = tableDataRichText({ thead: [], tbody: [{ body: [{ value: 'a\nb' }] }] });
    const paragraph = tableOf(value).children![0]!.children![0]!.children![0]!;
    expect(paragraph.children!.map((node) => node.type)).toEqual(['text', 'linebreak', 'text']);
  });

  it('is null for an empty table', () => {
    expect(tableDataRichText({ thead: [], tbody: [] })).toBeNull();
    expect(tableDataRichText(null)).toBeNull();
  });

  it('round-trips through richTextTableData', () => {
    expect(richTextTableData(tableDataRichText(data))).toEqual({
      thead: [{ value: 'Coverage' }, { value: 'Minimum' }],
      tbody: [
        { body: [{ value: 'Liability insurance' }, { value: '30/60/25' }] },
        { body: [{ value: 'See [rules](/texas/rules)' }, { value: '' }] },
      ],
    });
  });
});

describe('plainRichText', () => {
  it('is null without text, paragraphs per blank line otherwise', () => {
    expect(plainRichText('  ')).toBeNull();
    expect(plainRichText(null)).toBeNull();
    const value = plainRichText('Source: [CMS](https://cms.gov)\n\nUpdated 2026');
    expect(rootChildren(value).map((node) => node.type)).toEqual(['paragraph', 'paragraph']);
    expect(richTextPlain(value)).toBe('Source: [CMS](https://cms.gov)\nUpdated 2026');
  });
});

describe('emptyTable', () => {
  it('is a 3×3 grid with a header row', () => {
    const rows = tableOf(emptyTable()).children!;
    expect(rows.map((row) => row.children!.length)).toEqual([3, 3, 3]);
    expect(rows[0]!.children![0]!.headerState).toBe(1);
  });
});

describe('upgradeTablesIn / downgradeTablesIn', () => {
  const doc = () => ({
    root: {
      type: 'root',
      children: [
        { type: 'paragraph', children: [] },
        {
          type: 'block',
          fields: {
            blockType: 'simpleTable',
            title: 'Minimums',
            table_data: { thead: [{ value: 'A' }], tbody: [{ body: [{ value: '1' }] }] },
            footnote: 'Source: https://cms.gov',
          },
        },
        {
          type: 'block',
          fields: { blockType: 'chartCircle', footnote: '' },
        },
        { type: 'block', fields: { blockType: 'faq', footnote: 'not a chart' } },
      ],
    },
  });

  it('converts tables and chart footnotes, leaves other blocks alone', () => {
    const value = doc();
    expect(upgradeTablesIn(value)).toBe(true);
    const [, table, chart, faq] = value.root.children as { fields: Record<string, unknown> }[];
    expect(table!.fields.table_data).toBeUndefined();
    expect(richTextTableData(table!.fields.table)).toEqual({
      thead: [{ value: 'A' }],
      tbody: [{ body: [{ value: '1' }] }],
    });
    expect(richTextPlain(table!.fields.footnote)).toBe(
      'Source: [https://cms.gov](https://cms.gov)',
    );
    expect(chart!.fields.footnote).toBeNull();
    expect(faq!.fields.footnote).toBe('not a chart');
    expect(upgradeTablesIn(value)).toBe(false);
  });

  it('goes back down to the plain fields', () => {
    const value = doc();
    upgradeTablesIn(value);
    expect(downgradeTablesIn(value)).toBe(true);
    const [, table, chart] = value.root.children as { fields: Record<string, unknown> }[];
    expect(table!.fields.table).toBeUndefined();
    expect(table!.fields.table_data).toEqual({
      thead: [{ value: 'A' }],
      tbody: [{ body: [{ value: '1' }] }],
    });
    expect(chart!.fields.footnote).toBe('');
  });
});

describe('tableOnlyProblem', () => {
  const grid = tableDataRichText({ thead: [{ value: 'A' }], tbody: [] })!;
  const withChildren = (...extra: unknown[]) => ({
    root: { ...(grid.root as object), children: [...rootChildren(grid), ...extra] },
  });

  it('accepts one table, empty paragraphs beside it, and no value', () => {
    expect(tableOnlyProblem(grid)).toBeNull();
    expect(tableOnlyProblem(withChildren({ type: 'paragraph', children: [] }))).toBeNull();
    expect(tableOnlyProblem(null)).toBeNull();
  });

  it('refuses text, images or a second table beside it', () => {
    expect(tableOnlyProblem(withChildren(...rootChildren(plainRichText('stray'))))).toMatch(
      /Only the table/,
    );
    expect(tableOnlyProblem(withChildren({ type: 'upload', value: 1 }))).toMatch(/Only the table/);
    expect(tableOnlyProblem(withChildren(rootChildren(grid)[0]))).toMatch(/one table/);
  });
});

describe('text written by AI', () => {
  it('stays text: no link is made from "[a](url)" or an address', () => {
    const json = JSON.stringify(
      tableRichText(['Plan'], [['See [here](https://evil.example) or https://x.example']], {
        links: false,
      }),
    );
    expect(json).not.toContain('"type":"link"');
    expect(json).toContain('See [here](https://evil.example) or https://x.example');
    const footnote = JSON.stringify(plainRichText('[a](https://e.example)', { links: false }));
    expect(footnote).not.toContain('"type":"link"');
  });
});
