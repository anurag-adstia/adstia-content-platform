'use client';

import type { StudioSchema } from '@adstia/sdk';
import { useEffect, useMemo, useRef } from 'react';

import { pasteProblem, readCopied, writeCopied } from '@/studio/lib/clipboard';
import {
  copyBlock,
  duplicateRow,
  insertRow,
  moveRow,
  newRow,
  parentOfRow,
  remapPath,
  removeRow,
  type IndexMap,
} from '@/studio/lib/lists';
import {
  duplicateTextBlock,
  moveTextBlock,
  textBlockIndex,
  removeTextBlock,
  restoreTextBlock,
} from '@/studio/lib/richtext/blocks';
import { blockLabel, fieldLabel } from '@/studio/lib/selection';
import { listFieldAt } from '@/studio/lib/tree';
import { getIn } from '@/studio/lib/values';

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
  /** Copy a block of a blocks list (studio-admin.md §18); pasting works on any page of the site. */
  copy: (listPath: string, index: number) => void;
  /** The copied block, with fresh ids, at `at` of a blocks list; selected; Undo offered. */
  paste: (listPath: string, at: number) => void;
  /** Why the copied block cannot go in this blocks list now, or null. */
  pasteProblem: (listPath: string) => string | null;
  /**
   * Blocks embedded in rich text (milestone 5), by the text field's path and the block's id.
   * Inserting happens in the text editor, at the cursor.
   */
  text: {
    move: (fieldPath: string, id: string, by: -1 | 1) => void;
    duplicate: (fieldPath: string, id: string) => void;
    remove: (fieldPath: string, id: string) => void;
    copy: (fieldPath: string, id: string) => void;
  };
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
  setValue,
  selected,
  select,
  openPicker,
  offerUndo,
  report,
  inform,
  siteId,
  pageName,
}: {
  schema: StudioSchema;
  /** The page's values as of now. */
  current: () => Data;
  changeList: (listPath: string, list: unknown[], map: IndexMap) => void;
  setValue: (path: string, value: unknown) => void;
  selected: string | null;
  select: (path: string | null) => void;
  openPicker: (listPath: string, at: number) => void;
  offerUndo: (text: string, undo: () => void) => void;
  report: (text: string) => void;
  /** A short success notice ("Copied Carrier Cards."). */
  inform: (text: string) => void;
  /** The page's site: copied blocks paste only within it. */
  siteId: number | null;
  /** The page's name now, said where a copied block came from. */
  pageName: () => string;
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

    const keep = (block: Data) => {
      const label = blockLabel(schema, block.blockType);
      if (siteId === null) return report('This page has no site: its blocks cannot be copied.');
      const done = writeCopied({
        siteId,
        block: structuredClone(block) as Data & { blockType: string },
        from: pageName(),
      });
      if (done) inform(`Copied ${label}. Paste it with ⌘V on a block, or from + on any page.`);
      else report(`${label} could not be copied: the browser refused to keep it.`);
    };
    const problemAt = (listPath: string) => {
      const target = listAt(listPath);
      if (!target || siteId === null) return 'Blocks cannot be pasted here.';
      return pasteProblem(schema, readCopied(), {
        siteId,
        list: target.field,
        length: target.rows.length,
      });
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
      copy: (listPath, index) => {
        const target = listAt(listPath);
        const row = target?.rows[index];
        if (target?.field.type === 'blocks' && row) keep(row);
      },
      paste: (listPath, at) => {
        const problem = problemAt(listPath);
        const copied = readCopied();
        if (problem || !copied) return report(problem ?? 'Nothing copied yet.');
        const block = copyBlock(schema, copied.block);
        insert(listPath, at, block);
        const label = blockLabel(schema, block.blockType);
        offerUndo(`Pasted ${label}.`, () => {
          const now = listAt(listPath);
          const index = now?.rows.findIndex((row) => row.id === block.id) ?? -1;
          if (!now || index === -1) return;
          const change = removeRow(now.rows, index);
          apply(listPath, change.list, change.map, parentOfRow(`${listPath}.${index}`));
        });
      },
      pasteProblem: problemAt,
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
      text: {
        copy: (fieldPath, id) => {
          const value = getIn(current(), fieldPath) as { root?: { children?: Data[] } } | undefined;
          const node = value?.root?.children?.[textBlockIndex(value, id)];
          if (node && typeof node.fields === 'object' && node.fields) keep(node.fields as Data);
        },
        move: (fieldPath, id, by) => {
          const next = moveTextBlock(getIn(current(), fieldPath), id, by);
          if (next) setValue(fieldPath, next);
        },
        duplicate: (fieldPath, id) => {
          const result = duplicateTextBlock(schema, getIn(current(), fieldPath), id);
          if (!result) return;
          setValue(fieldPath, result.value);
          selectedRef.current = `${fieldPath}#${result.id}`;
          select(selectedRef.current);
        },
        remove: (fieldPath, id) => {
          const result = removeTextBlock(getIn(current(), fieldPath), id);
          if (!result) return;
          const label = blockLabel(schema, (result.node.fields as Data).blockType);
          setValue(fieldPath, result.value);
          // The block (or something inside it) was selected: go to what holds the text.
          const was = selectedRef.current;
          if (
            was !== null &&
            (was === `${fieldPath}#${id}` || was.startsWith(`${fieldPath}#${id}.`))
          ) {
            const dot = fieldPath.lastIndexOf('.');
            selectedRef.current = dot === -1 ? null : fieldPath.slice(0, dot);
            select(selectedRef.current);
          }
          offerUndo(`Deleted ${label}.`, () => {
            const restored = restoreTextBlock(
              getIn(current(), fieldPath),
              result.index,
              result.node,
            );
            if (!restored) {
              report(`${label} could not be put back: its text is no longer on the page.`);
              return;
            }
            setValue(fieldPath, restored);
            selectedRef.current = `${fieldPath}#${id}`;
            select(selectedRef.current);
          });
        },
      },
    } satisfies ListActions;
  }, [
    schema,
    current,
    changeList,
    setValue,
    select,
    openPicker,
    offerUndo,
    report,
    inform,
    siteId,
    pageName,
  ]);
}
