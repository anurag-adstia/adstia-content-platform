import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import {
  cannotAdd,
  duplicateRow,
  insertRow,
  insertRows,
  moveRow,
  newId,
  newRow,
  parentOfRow,
  remapPath,
  removeRow,
  rowOf,
  rowIdsAlong,
  rowKey,
  removeRowsById,
} from '@/studio/lib/lists';
import { findField } from '@/studio/lib/selection';
import { getIn } from '@/studio/lib/values';

import { homeDoc, schema } from '../fixtures/schema';

type Data = Record<string, unknown>;

const rows = (...ids: string[]) => ids.map((id) => ({ id }));
const ids = (list: Data[]) => list.map((row) => row.id);
const sections = findField(schema.pages, 'sections')!;
const contentSections = findField(schema.pages, 'contentSections')!;

describe('newId', () => {
  it('makes 24 hex characters, different each time', () => {
    const made = new Set(Array.from({ length: 50 }, newId));
    expect(made.size).toBe(50);
    for (const id of made) expect(id).toMatch(/^[0-9a-f]{24}$/);
  });
});

describe('newRow', () => {
  it('makes a block of an allowed type, with empty lists and an id', () => {
    const row = newRow(schema, sections, 'pageSection');
    expect(row).toEqual({ id: expect.any(String), blockType: 'pageSection', innerSection: [] });
  });

  it('refuses a block the list does not allow', () => {
    expect(() => newRow(schema, sections, 'tabs')).toThrow(/not allowed/);
    expect(() => newRow(schema, sections)).toThrow(/not allowed/);
  });

  it('makes an array row with defaults, through groups and layout fields', () => {
    const list: StudioField = {
      type: 'array',
      name: 'cards',
      fields: [
        { type: 'text', name: 'title', defaultValue: 'New card' },
        { type: 'row', fields: [{ type: 'checkbox', name: 'wide', defaultValue: false }] },
        {
          type: 'group',
          name: 'style',
          fields: [{ type: 'select', name: 'tone', defaultValue: ['a', 'b'] }],
        },
        { type: 'text', name: 'createdBy', system: 'set by the CMS', defaultValue: 'x' },
      ],
    };
    const row = newRow(schema, list);
    expect(row).toEqual({
      id: expect.any(String),
      title: 'New card',
      wide: false,
      style: { tone: ['a', 'b'] },
    });
    // Defaults are copied, never shared with the schema.
    (row.style as Data).tone = [];
    expect(newRow(schema, list).style).toEqual({ tone: ['a', 'b'] });
  });

  it('starts a named tab as an empty group', () => {
    const list: StudioField = {
      type: 'array',
      name: 'x',
      fields: [{ type: 'tabs', tabs: [{ name: 'seo', fields: [{ type: 'text', name: 't' }] }] }],
    };
    expect(newRow(schema, list)).toEqual({ id: expect.any(String), seo: {} });
  });
});

describe('insertRows, removeRowsById', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const ids = (rows: { id?: unknown }[]) => rows.map((row) => row.id);

  it('inserts several rows together, and the rows after them move along', () => {
    const change = insertRows(list, 1, [{ id: 'x' }, { id: 'y' }]);
    expect(ids(change.list)).toEqual(['a', 'x', 'y', 'b', 'c']);
    expect([0, 1, 2].map(change.map)).toEqual([0, 3, 4]);
    expect(ids(insertRows(list, 3, [{ id: 'x' }]).list)).toEqual(['a', 'b', 'c', 'x']);
    expect(() => insertRows(list, 4, [{ id: 'x' }])).toThrow();
  });

  it('takes rows out by id, and says where the others went', () => {
    const change = removeRowsById(
      [{ id: 'a' }, { id: 'x' }, { id: 'b' }, { id: 'y' }],
      new Set(['x', 'y']),
    );
    expect(ids(change.list)).toEqual(['a', 'b']);
    expect([0, 1, 2, 3].map(change.map)).toEqual([0, null, 1, null]);
  });
});

describe('insertRow, moveRow, removeRow', () => {
  it('inserts anywhere from the start to the end, and says where old rows went', () => {
    const list = rows('a', 'b', 'c');
    const start = insertRow(list, 0, { id: 'n' });
    expect(ids(start.list)).toEqual(['n', 'a', 'b', 'c']);
    expect([0, 1, 2].map(start.map)).toEqual([1, 2, 3]);
    const middle = insertRow(list, 2, { id: 'n' });
    expect(ids(middle.list)).toEqual(['a', 'b', 'n', 'c']);
    expect([0, 1, 2].map(middle.map)).toEqual([0, 1, 3]);
    expect(ids(insertRow(list, 3, { id: 'n' }).list)).toEqual(['a', 'b', 'c', 'n']);
    expect(() => insertRow(list, 4, { id: 'n' })).toThrow();
    expect(ids(list)).toEqual(['a', 'b', 'c']);
  });

  it('moves down and up, shifting the rows in between', () => {
    const list = rows('a', 'b', 'c', 'd');
    const down = moveRow(list, 0, 2);
    expect(ids(down.list)).toEqual(['b', 'c', 'a', 'd']);
    expect([0, 1, 2, 3].map(down.map)).toEqual([2, 0, 1, 3]);
    const up = moveRow(list, 3, 1);
    expect(ids(up.list)).toEqual(['a', 'd', 'b', 'c']);
    expect([0, 1, 2, 3].map(up.map)).toEqual([0, 2, 3, 1]);
    // Every row lands where the map says.
    for (const change of [down, up]) {
      list.forEach((row, index) => expect(change.list[change.map(index)!]).toBe(row));
    }
    expect(() => moveRow(list, 0, 4)).toThrow();
  });

  it('removes a row and returns it', () => {
    const change = removeRow(rows('a', 'b', 'c'), 1);
    expect(ids(change.list)).toEqual(['a', 'c']);
    expect(change.removed).toEqual({ id: 'b' });
    expect([0, 1, 2].map(change.map)).toEqual([0, null, 1]);
    expect(() => removeRow([], 0)).toThrow();
  });
});

describe('duplicateRow', () => {
  it('puts a deep copy right after the original, with fresh ids everywhere inside', () => {
    const doc = homeDoc();
    const change = duplicateRow(schema, sections, doc.sections as Data[], 1);
    expect(change.list).toHaveLength(3);
    const [, original, copy] = change.list as [Data, Data, Data];
    expect(copy.id).not.toBe(original.id);
    expect(copy.title).toBe('Why us');

    const allIds = (row: Data) => [
      row.id,
      getIn(row, 'innerSection.0.id'),
      getIn(row, 'innerSection.1.id'),
      getIn(row, 'innerSection.1.items.0.id'),
      // The block embedded in the tab's rich text.
      (
        (getIn(row, 'innerSection.1.items.0.content') as { root: { children: Data[] } }).root
          .children[1]!.fields as Data
      ).id,
    ];
    const before = allIds(original);
    const after = allIds(copy);
    expect(before).toEqual(['s1', 'i0', 'i1', 't0', 'emb']);
    for (const id of after) {
      expect(id).toMatch(/^[0-9a-f]{24}$/);
      expect(before).not.toContain(id);
    }
    // The original is untouched, and nothing is shared with the copy.
    expect(allIds(homeDoc().sections[1] as Data)).toEqual(before);
    (getIn(copy, 'innerSection.1.items.0') as Data).label = 'Changed';
    expect(getIn(original, 'innerSection.1.items.0.label')).toBe('First');
  });

  it('copies an array row, renewing the blocks inside it', () => {
    const list = [{ id: 'c0', title: 'Basics', blocks: [{ id: 'b0', blockType: 'tabs' }] }];
    const { list: next } = duplicateRow(schema, contentSections, list, 0);
    expect(next[1]).toMatchObject({ title: 'Basics', blocks: [{ blockType: 'tabs' }] });
    expect(getIn(next[1], 'blocks.0.id')).not.toBe('b0');
  });
});

describe('paths', () => {
  it('follows rows of the changed list, and leaves other paths alone', () => {
    const { map } = removeRow(rows('a', 'b', 'c'), 1);
    expect(remapPath('sections.2', 'sections', map)).toBe('sections.1');
    expect(remapPath('sections.2.innerSection.0', 'sections', map)).toBe(
      'sections.1.innerSection.0',
    );
    expect(remapPath('sections.1.title', 'sections', map)).toBeNull();
    expect(remapPath('sections.0', 'sections', map)).toBe('sections.0');
    expect(remapPath('sections', 'sections', map)).toBe('sections');
    // Not inside the list, though the name starts the same.
    expect(remapPath('sectionsExtra.2', 'sections', map)).toBe('sectionsExtra.2');
    expect(remapPath('heroSection.heading', 'sections', map)).toBe('heroSection.heading');
    // A nested list: only its own rows move.
    expect(remapPath('sections.1.innerSection.2', 'sections.1.innerSection', map)).toBe(
      'sections.1.innerSection.1',
    );
    expect(remapPath('sections.2', 'sections.1.innerSection', map)).toBe('sections.2');
  });

  it('knows rows, their lists and what contains them', () => {
    expect(rowOf('sections.1.innerSection.3')).toEqual({
      list: 'sections.1.innerSection',
      index: 3,
    });
    expect(rowOf('sections')).toBeNull();
    expect(rowOf('a.content#emb')).toBeNull();
    expect(rowOf('a.content#emb.items.0')).toEqual({ list: 'a.content#emb.items', index: 0 });
    expect(parentOfRow('sections.1.innerSection.3')).toBe('sections.1');
    expect(parentOfRow('heroSection.button.0')).toBe('heroSection');
    expect(parentOfRow('sections.0')).toBeNull();
  });
});

describe('cannotAdd', () => {
  it('stops at maxRows', () => {
    const one: StudioField = { type: 'array', name: 'form', maxRows: 1 };
    expect(cannotAdd(one, 0)).toBeNull();
    expect(cannotAdd(one, 1)).toBe('At most 1 row');
    expect(cannotAdd({ ...one, maxRows: 3 }, 3)).toBe('At most 3 rows');
    expect(cannotAdd(sections, 100)).toBeNull();
  });
});

describe('rowIdsAlong', () => {
  it('changes when a row on the path moved, not when the list itself changed', () => {
    const doc = {
      body: [
        { id: 'a', items: [{ id: 'x' }] },
        { id: 'b', items: [] },
      ],
    };
    const along = rowIdsAlong(doc, 'body.1.items');
    expect(along).toBe('b');
    expect(rowIdsAlong({ body: [doc.body[1], doc.body[0]] }, 'body.1.items')).not.toBe(along);
    expect(
      rowIdsAlong({ body: [doc.body[0], { id: 'b', items: [{ id: 'y' }] }] }, 'body.1.items'),
    ).toBe(along);
  });
});

describe('rowKey', () => {
  it('names rows by id, so a moved row keeps its key', () => {
    const a = { id: 'a', items: [{ id: 'x' }] };
    const b = { id: 'b', items: [] };
    expect(rowKey({ body: [a, b] }, 'body.0.items.0')).toBe('body.@a.items.@x');
    expect(rowKey({ body: [b, a] }, 'body.1.items.0')).toBe('body.@a.items.@x');
    expect(rowKey({ body: [{ name: 'no id' }] }, 'body.0')).toBe('body.0');
  });
});
