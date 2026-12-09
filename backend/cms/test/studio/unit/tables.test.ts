import { $getRoot, $createRangeSelection, $setSelection, type TextNode } from 'lexical';
import { describe, expect, it } from 'vitest';

import {
  $insertTable,
  $tableAction,
  $tablePosition,
  MAX_TABLE_COLUMNS,
} from '@/studio/lib/richtext/tables';
import { headlessEditor, roundTripDifference } from '@/studio/lib/richtext/serialize';

import { paragraph, root, text } from '../fixtures/richText';

interface Data {
  type?: string;
  headerState?: number;
  children: Data[];
  root: Data;
}

/** An editor holding one paragraph, with the cursor at its end. */
function editorWithText(value = 'Intro') {
  const editor = headlessEditor();
  editor.setEditorState(editor.parseEditorState(JSON.stringify(root(paragraph(text(value))))));
  run(editor, () => {
    const node = $getRoot().getFirstDescendant() as TextNode;
    const selection = $createRangeSelection();
    selection.anchor.set(node.getKey(), value.length, 'text');
    selection.focus.set(node.getKey(), value.length, 'text');
    $setSelection(selection);
  });
  return editor;
}
const run = <T>(editor: ReturnType<typeof headlessEditor>, fn: () => T): T => {
  let result!: T;
  editor.update(
    () => {
      result = fn();
    },
    { discrete: true },
  );
  return result;
};
const json = (editor: ReturnType<typeof headlessEditor>) =>
  editor.getEditorState().toJSON() as unknown as Data;
const tableOf = (editor: ReturnType<typeof headlessEditor>) =>
  json(editor).root.children.find((node) => node.type === 'table')!;
const shape = (table: Data) =>
  table.children.map((row) => row.children.map((cell) => cell.headerState!));

describe('tables (studio-admin.md §23)', () => {
  it('inserts a table after the text, with a header row, the cursor in its first cell', () => {
    const editor = editorWithText();
    run(editor, () => $insertTable(3, 2, true));
    const children = json(editor).root.children as Data[];
    expect(children.map((node) => node.type)).toEqual(['paragraph', 'table', 'paragraph']);
    // headerState: 1 = header row, 0 = plain cell.
    expect(shape(tableOf(editor))).toEqual([
      [1, 1],
      [0, 0],
      [0, 0],
    ]);
    expect(run(editor, () => $tablePosition())).toEqual({
      row: 0,
      column: 0,
      rows: 3,
      columns: 2,
      headerRow: true,
      headerColumn: false,
    });
  });

  it('keeps sizes in bounds', () => {
    const editor = editorWithText();
    run(editor, () => $insertTable(0, 99, false));
    const table = tableOf(editor);
    expect(table.children).toHaveLength(1);
    expect(table.children[0]!.children).toHaveLength(MAX_TABLE_COLUMNS);
  });

  it('adds and deletes rows and columns at the cursor, and toggles headers', () => {
    const editor = editorWithText();
    run(editor, () => $insertTable(2, 2, true));
    run(editor, () => $tableAction('rowBelow'));
    run(editor, () => $tableAction('columnRight'));
    expect(shape(tableOf(editor))).toEqual([
      [1, 1, 1],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    // The cursor follows the new column (Lexical): column 2 of row 1.
    expect(run(editor, () => $tablePosition())).toMatchObject({ row: 0, column: 1 });
    run(editor, () => $tableAction('headerColumn'));
    // 2 = header column, 3 = both.
    expect(shape(tableOf(editor))).toEqual([
      [1, 3, 1],
      [0, 2, 0],
      [0, 2, 0],
    ]);
    run(editor, () => $tableAction('headerRow'));
    expect(shape(tableOf(editor))[0]).toEqual([0, 2, 0]);
    run(editor, () => $tableAction('deleteRow'));
    run(editor, () => $tableAction('deleteColumn'));
    expect(shape(tableOf(editor)).map((row) => row.length)).toEqual([2, 2]);
    expect(tableOf(editor).children).toHaveLength(2);
  });

  it('deletes the table, and deleting its last row deletes it too', () => {
    const editor = editorWithText();
    run(editor, () => $insertTable(2, 2, false));
    run(editor, () => $tableAction('deleteTable'));
    expect((json(editor).root.children as Data[]).map((node) => node.type)).toEqual([
      'paragraph',
      'paragraph',
    ]);
    run(editor, () => $insertTable(1, 2, false));
    run(editor, () => $tableAction('deleteRow'));
    expect((json(editor).root.children as Data[]).some((node) => node.type === 'table')).toBe(
      false,
    );
  });

  it('is outside a table in plain text', () => {
    expect(run(editorWithText(), () => $tablePosition())).toBeNull();
  });

  it('a table as Payload stores it comes back unchanged', () => {
    const editor = editorWithText();
    run(editor, () => $insertTable(2, 2, true));
    expect(roundTripDifference(editor.getEditorState().toJSON() as never)).toBeNull();
  });
});
