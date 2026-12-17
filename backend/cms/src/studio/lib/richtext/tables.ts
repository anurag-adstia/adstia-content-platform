import {
  $createTableNodeWithDimensions,
  $deleteTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $findCellNode,
  $findTableNode,
  $getTableColumnIndexFromTableCellNode,
  $getTableRowIndexFromTableCellNode,
  $insertTableColumnAtSelection,
  $insertTableRowAtSelection,
  $setTableColumnIsHeader,
  $isTableCellNode,
  $isTableNode,
  $isTableSelection,
  $setTableRowIsHeader,
  TableCellHeaderStates,
  type TableCellNode,
  type TableNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isElementNode,
  $isRangeSelection,
  type RootNode,
} from 'lexical';

/**
 * Tables in rich text (studio-admin.md §23), as Lexical updates. Call them inside
 * `editor.update`. Lexical's own table nodes, as Payload's table feature stores them.
 */

export const MAX_TABLE_ROWS = 30;
export const MAX_TABLE_COLUMNS = 8;

/** Where the cursor is in a table, or null outside one. */
export interface TablePosition {
  row: number;
  column: number;
  rows: number;
  columns: number;
  /** The cursor's row is a header row; its column a header column. */
  headerRow: boolean;
  headerColumn: boolean;
}

/** The widest row's number of cells. */
const $columnCount = (table: TableNode) =>
  Math.max(
    0,
    ...table.getChildren().map((row) => ($isElementNode(row) ? row.getChildrenSize() : 0)),
  );

function $cellAtCursor(): { cell: TableCellNode; table: TableNode } | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const cell = $findCellNode(selection.anchor.getNode());
  const table = cell && $findTableNode(cell);
  return cell && table ? { cell, table } : null;
}

export function $tablePosition(): TablePosition | null {
  const found = $cellAtCursor();
  if (!found) return null;
  const { cell, table } = found;
  const row = $getTableRowIndexFromTableCellNode(cell);
  const column = $getTableColumnIndexFromTableCellNode(cell);
  const rows = table.getChildrenSize();
  const columns = $columnCount(table);
  return {
    row,
    column,
    rows,
    columns,
    headerRow: cell.hasHeaderState(TableCellHeaderStates.ROW),
    headerColumn: cell.hasHeaderState(TableCellHeaderStates.COLUMN),
  };
}

const clamp = (value: number, max: number) =>
  Math.min(max, Math.max(1, Math.floor(Number.isFinite(value) ? value : 1)));

/**
 * Puts a table at the cursor (after the selected words, never in their place), or at the end;
 * the cursor goes into its first cell. A paragraph follows it, so there is somewhere to type.
 */
export function $insertTable(rows: number, columns: number, headerRow: boolean): TableNode {
  const table = $createTableNodeWithDimensions(
    clamp(rows, MAX_TABLE_ROWS),
    clamp(columns, MAX_TABLE_COLUMNS),
    { rows: headerRow, columns: false },
  );
  const selection = $getSelection();
  if ($isRangeSelection(selection) && !$findCellNode(selection.anchor.getNode())) {
    if (!selection.isCollapsed()) {
      const end = selection.isBackward() ? selection.anchor : selection.focus;
      selection.anchor.set(end.key, end.offset, end.type);
      selection.focus.set(end.key, end.offset, end.type);
    }
    $insertNodes([table]);
  } else {
    $getRoot().append(table);
  }
  if (!table.getNextSibling()) table.insertAfter($createParagraphNode());
  table.getFirstDescendant()?.selectStart();
  return table;
}

export type TableAction =
  | 'rowAbove'
  | 'rowBelow'
  | 'columnLeft'
  | 'columnRight'
  | 'deleteRow'
  | 'deleteColumn'
  | 'headerRow'
  | 'headerColumn'
  | 'deleteTable';

/** One of the table bar's actions, at the cursor's cell. */
export function $tableAction(action: TableAction) {
  const found = $cellAtCursor();
  if (!found) return;
  const { cell, table } = found;
  switch (action) {
    case 'rowAbove':
    case 'rowBelow':
      $insertTableRowAtSelection(action === 'rowBelow');
      return;
    case 'columnLeft':
    case 'columnRight':
      $insertTableColumnAtSelection(action === 'columnRight');
      return;
    case 'deleteRow':
      if (table.getChildrenSize() <= 1) return $removeTable(table);
      $deleteTableRowAtSelection();
      return;
    case 'deleteColumn': {
      const columns = (
        table.getFirstChild() as { getChildrenSize?: () => number } | null
      )?.getChildrenSize?.();
      if ((columns ?? 0) <= 1) return $removeTable(table);
      $deleteTableColumnAtSelection();
      return;
    }
    case 'headerRow':
      $setTableRowIsHeader(
        table,
        $getTableRowIndexFromTableCellNode(cell),
        !cell.hasHeaderState(TableCellHeaderStates.ROW),
      );
      return;
    case 'headerColumn':
      $setTableColumnIsHeader(
        table,
        $getTableColumnIndexFromTableCellNode(cell),
        !cell.hasHeaderState(TableCellHeaderStates.COLUMN),
      );
      return;
    case 'deleteTable':
      $removeTable(table);
  }
}

/** Takes the table out; the cursor goes to what follows it (or what was before). */
function $removeTable(table: TableNode) {
  const next = table.getNextSibling() ?? table.getPreviousSibling();
  table.remove();
  if (next) next.selectStart();
  else $getRoot().append($createParagraphNode()).selectStart();
}

/**
 * A table-only field (the Table block's grid): exactly one table and nothing beside it. Run as
 * a root transform, so it holds after every change: text, images or other tables that end up
 * beside the table go, and a deleted table comes back as a new 3×3 one with a header row.
 * True when the root was changed.
 */
export function $keepOneTable(root: RootNode): boolean {
  let changed = false;
  let kept = false;
  for (const child of root.getChildren()) {
    if ($isTableNode(child) && !kept) {
      kept = true;
      continue;
    }
    child.remove();
    changed = true;
  }
  if (!kept) {
    root.append($createTableNodeWithDimensions(3, 3, { rows: true, columns: false }));
    changed = true;
  }
  return changed;
}

/**
 * Selected cells (a cell selection) emptied, the rows and columns kept: what Delete, Backspace
 * and Cut do in a table-only field, where Lexical would remove a fully selected table. The
 * cursor goes to the first of them. False when the selection is not a cell selection.
 */
export function $clearSelectedCells(): boolean {
  const selection = $getSelection();
  if (!$isTableSelection(selection)) return false;
  const cells = selection.getNodes().filter($isTableCellNode);
  for (const cell of cells) {
    cell.clear();
    cell.append($createParagraphNode());
  }
  cells[0]?.selectStart();
  return true;
}
