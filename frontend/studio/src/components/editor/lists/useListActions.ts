'use client';

import type { StudioSchema } from '@adstia/sdk';
import { useEffect, useMemo, useRef } from 'react';

import {
  duplicateRow,
  insertRow,
  moveRow,
  newRow,
  parentOfRow,
  remapPath,
  removeRow,
  type IndexMap,
} from '@/lib/lists';
import { blockLabel, fieldLabel } from '@/lib/selection';
import { listFieldAt } from '@/lib/tree';
import { getIn } from '@/lib/values';

type Data = Record<string, unknown>;

/** Add, move, duplicate and delete rows of any list (studio.md §8, milestone 4). */
export interface ListActions {
  /** Add at `at`: an array row at once; for a blocks field, the picker opens first. */
  add: (listPath: string, at: number) => void;
  /** Add a block chosen in the picker, and select it. */
  insertBlock: (listPath: string, at: number, blockType: string) => void;
  move: (listPath: string, from: number, to: number) => void;
  duplicate: (listPath: string, index: number) => void;
  /** Delete at once; the editor offers Undo. */
  remove: (listPath: string, index: number) => void;
}

/** Puts keyboard focus on the row `path` inside `scope` once it has rendered. */
export function focusRow(scope: Element | null | undefined, path: string) {
  if (!scope) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      scope.querySelector<HTMLElement>(`[data-row="${CSS.escape(path)}"]`)?.focus(),
    ),
  );
}

export function useListActions({
  schema,
  current,
  changeList,
  selected,
  select,
  openPicker,
  offerUndo,
  report,
}: {
  schema: StudioSchema;
  /** The page's values as of now. */
  current: () => Data;
  changeList: (listPath: string, list: unknown[], map: IndexMap) => void;
  selected: string | null;
  select: (path: string | null) => void;
  openPicker: (listPath: string, at: number) => void;
  offerUndo: (text: string, undo: () => void) => void;
  report: (text: string) => void;
}): ListActions {
  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  return useMemo(() => {
    const listAt = (listPath: string) => {
      const doc = current();
      const field = listFieldAt(schema, doc, listPath);
      const value = getIn(doc, listPath);
      return field ? { field, rows: (Array.isArray(value) ? value : []) as Data[] } : null;
    };
    /** The change, with the selection following its row (or `fallback` if its row is gone). */
    const apply = (listPath: string, list: Data[], map: IndexMap, fallback?: string | null) => {
      changeList(listPath, list, map);
      const was = selectedRef.current;
      if (was === null) return;
      const now = remapPath(was, listPath, map);
      if (now !== was) {
        selectedRef.current = now ?? fallback ?? null;
        select(selectedRef.current);
      }
    };

    const insert = (listPath: string, at: number, row: Data) => {
      const target = listAt(listPath);
      if (!target) return;
      const change = insertRow(target.rows, Math.min(at, target.rows.length), row);
      apply(listPath, change.list, change.map);
      selectedRef.current = `${listPath}.${Math.min(at, target.rows.length)}`;
      select(selectedRef.current);
    };

    return {
      add: (listPath, at) => {
        const target = listAt(listPath);
        if (!target) return;
        if (target.field.type === 'blocks') openPicker(listPath, at);
        else insert(listPath, at, newRow(schema, target.field));
      },
      insertBlock: (listPath, at, blockType) => {
        const target = listAt(listPath);
        if (target) insert(listPath, at, newRow(schema, target.field, blockType));
      },
      move: (listPath, from, to) => {
        const target = listAt(listPath);
        if (!target || to < 0 || to >= target.rows.length || from === to) return;
        const change = moveRow(target.rows, from, to);
        apply(listPath, change.list, change.map);
      },
      duplicate: (listPath, index) => {
        const target = listAt(listPath);
        if (!target || !target.rows[index]) return;
        const change = duplicateRow(schema, target.field, target.rows, index);
        apply(listPath, change.list, change.map);
        selectedRef.current = `${listPath}.${index + 1}`;
        select(selectedRef.current);
      },
      remove: (listPath, index) => {
        const target = listAt(listPath);
        if (!target || !target.rows[index]) return;
        const change = removeRow(target.rows, index);
        const label =
          target.field.type === 'blocks'
            ? blockLabel(schema, change.removed.blockType)
            : `${target.field.labels?.singular ?? fieldLabel(target.field)} ${index + 1}`;
        apply(listPath, change.list, change.map, parentOfRow(`${listPath}.${index}`));
        offerUndo(`Deleted ${label}.`, () => {
          const now = listAt(listPath);
          if (!now) {
            report(`${label} could not be put back: its list is no longer on the page.`);
            return;
          }
          insert(listPath, index, change.removed);
        });
      },
    } satisfies ListActions;
  }, [schema, current, changeList, select, openPicker, offerUndo, report]);
}
