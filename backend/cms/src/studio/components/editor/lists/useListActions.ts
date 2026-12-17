'use client';

import type { StudioField, StudioSchema } from '@adstia/sdk';
import { useEffect, useMemo, useRef } from 'react';

import {
  copiedLabel,
  listShape,
  pasteProblem,
  readCopied,
  writeCopied,
  type CopiedThing,
} from '@/studio/lib/clipboard';
import {
  copyBlock,
  copyRow,
  duplicateRow,
  insertRow,
  insertRows,
  moveRow,
  newRow,
  parentOfRow,
  remapPath,
  removeRow,
  removeRowsById,
  rowOf,
  type IndexMap,
} from '@/studio/lib/lists';
import {
  duplicateTextBlock,
  moveTextBlock,
  textBlockIndex,
  removeTextBlock,
  restoreTextBlock,
} from '@/studio/lib/richtext/blocks';
import { faqValue, splitValue } from '@/studio/lib/richtext/document';
import { groupBlocksPath, liftPlace, type LiftPlace } from '@/studio/lib/lift';
import { blockLabel, fieldLabel } from '@/studio/lib/selection';
import { listFieldAt } from '@/studio/lib/tree';
import { getIn } from '@/studio/lib/values';

type Data = Record<string, unknown>;

/** Add, move, duplicate and delete rows of any list (studio.md §8, milestone 4). */
export interface ListActions {
  /** Add at `at`: an array row at once; for a blocks field, the picker opens first. */
  add: (listPath: string, at: number) => void;
  /** Add a blank row to a list of rows (the row chooser's Blank), and select it. */
  insertBlank: (listPath: string, at: number) => void;
  /** Add a block chosen in the picker, and select it. */
  insertBlock: (listPath: string, at: number, blockType: string) => void;
  move: (listPath: string, from: number, to: number) => void;
  duplicate: (listPath: string, index: number) => void;
  /** Delete at once; the editor offers Undo. */
  remove: (listPath: string, index: number) => void;
  /** Copy a row: a block, or an array row such as a Section group (studio-admin.md §18, §19). */
  copy: (listPath: string, index: number) => void;
  /** The copied thing, with fresh ids, at `at` of a list; selected; Undo offered. */
  paste: (listPath: string, at: number) => void;
  /** Why the copied thing cannot go in this list now, or null. */
  pasteProblem: (listPath: string) => string | null;
  /** Insert a copy of `thing` (a saved section, §19.2) at `at`; selected; Undo offered. */
  place: (listPath: string, at: number, thing: CopiedThing, label: string) => void;
  /**
   * New rows (a pasted document's sections, §30) at `at`, the first selected; one Undo takes
   * them all out, and runs `undoAlso` (what else the paste changed).
   */
  placeRows: (
    listPath: string,
    at: number,
    rows: Data[],
    done: string,
    undoAlso?: () => void,
  ) => void;
  /**
   * Split into sections (§30): a Content Section's text cut at its H2s, the first part kept in
   * it and one new Content Section after it for each other part. Undo offered.
   */
  splitText: (fieldPath: string) => void;
  /**
   * Make an FAQ block (§31): a Content Section's FAQ written as text (an FAQ H2, then H3 or bold
   * questions with their answers) gets its questions in one FAQ block. Undo offered.
   */
  faqText: (fieldPath: string) => void;
  /** The block or row at `index` as a thing to keep, or null. */
  thingAt: (listPath: string, index: number) => CopiedThing | null;
  /** Save as section… (§19.2): opens the editor's dialog for this block or row. */
  saveAs: (listPath: string, index: number) => void;
  /**
   * Move to Page sections: whether the block at `index` of an Article body's group can go into
   * the page's own sections (null: not offered there), and the move itself, with Undo.
   */
  liftable: (listPath: string, index: number) => LiftPlace | null;
  lift: (listPath: string, index: number) => void;
  /**
   * Blocks embedded in rich text (milestone 5), by the text field's path and the block's id.
   * Inserting happens in the text editor, at the cursor.
   */
  text: {
    move: (fieldPath: string, id: string, by: -1 | 1) => void;
    duplicate: (fieldPath: string, id: string) => void;
    remove: (fieldPath: string, id: string) => void;
    copy: (fieldPath: string, id: string) => void;
    saveAs: (fieldPath: string, id: string) => void;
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
  openSave,
  chooseRow,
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
  /** Opens Save as section for a block or row (§19.2). */
  openSave?: (thing: CopiedThing) => void;
  /**
   * Adding to a list of rows: opens a chooser (blank, paste, saved sections) and returns true
   * when there is something to choose; false adds a blank row at once (§19.2).
   */
  chooseRow?: (listPath: string, at: number, field: StudioField) => boolean;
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

    const keep = (thing: CopiedThing) => {
      const label = copiedLabel(schema, thing);
      if (siteId === null) return report('This page has no site: nothing on it can be copied.');
      const done = writeCopied({ ...structuredClone(thing), siteId, from: pageName() });
      if (done) {
        inform(
          thing.kind === 'block'
            ? `Copied ${label}. Paste it with ⌘V on a block, or from + on any page.`
            : `Copied ${label}. Paste it with ⌘V on a ${label}, or from + on any page.`,
        );
      } else report(`${label} could not be copied: the browser refused to keep it.`);
    };
    const thingOf = (field: StudioField, row: Data): CopiedThing =>
      field.type === 'blocks'
        ? { kind: 'block', block: row as Data & { blockType: string } }
        : {
            kind: 'row',
            row,
            shape: listShape(field),
            label: field.labels?.singular ?? fieldLabel(field),
          };
    /** The data of the block `id` in a rich-text field, or null. */
    const textBlock = (fieldPath: string, id: string) => {
      const value = getIn(current(), fieldPath) as { root?: { children?: Data[] } } | undefined;
      const node = value?.root?.children?.[textBlockIndex(value, id)];
      return node && typeof node.fields === 'object' && node.fields
        ? (node.fields as Data & { blockType: string })
        : null;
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

    /** Why `adding` more rows do not fit a list of `length` (its most rows), or null. */
    const tooMany = (field: StudioField, length: number, adding: number) =>
      field.maxRows !== undefined && length + adding > field.maxRows
        ? `this list takes at most ${field.maxRows} rows`
        : null;
    const insert = (listPath: string, at: number, row: Data) => {
      const target = listAt(listPath);
      if (!target) return;
      const change = insertRow(target.rows, Math.min(at, target.rows.length), row);
      apply(listPath, change.list, change.map);
      selectedRef.current = `${listPath}.${Math.min(at, target.rows.length)}`;
      select(selectedRef.current);
    };
    /** A copy of `thing` (fresh ids) at `at`, with Undo. The caller checked it fits. */
    const placeThing = (listPath: string, at: number, thing: CopiedThing, done: string) => {
      const target = listAt(listPath);
      if (!target) return;
      const row =
        thing.kind === 'block'
          ? copyBlock(schema, thing.block)
          : copyRow(schema, target.field, thing.row);
      insert(listPath, at, row);
      offerUndo(done, () => {
        const now = listAt(listPath);
        const index = now?.rows.findIndex((each) => each.id === row.id) ?? -1;
        if (!now || index === -1) return;
        const change = removeRow(now.rows, index);
        apply(listPath, change.list, change.map, parentOfRow(`${listPath}.${index}`));
      });
    };

    return {
      add: (listPath, at) => {
        const target = listAt(listPath);
        if (!target) return;
        if (target.field.type === 'blocks') openPicker(listPath, at);
        else if (!chooseRow?.(listPath, at, target.field)) {
          insert(listPath, at, newRow(schema, target.field));
        }
      },
      insertBlank: (listPath, at) => {
        const target = listAt(listPath);
        if (target && target.field.type !== 'blocks') {
          insert(listPath, at, newRow(schema, target.field));
        }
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
        if (target && row) keep(thingOf(target.field, row));
      },
      paste: (listPath, at) => {
        const problem = problemAt(listPath);
        const copied = readCopied();
        if (problem || !copied) return report(problem ?? 'Nothing copied yet.');
        placeThing(listPath, at, copied, `Pasted ${copiedLabel(schema, copied)}.`);
      },
      pasteProblem: problemAt,
      place: (listPath, at, thing, label) => placeThing(listPath, at, thing, `Added ${label}.`),
      placeRows: (listPath, at, rows, done, undoAlso) => {
        const target = listAt(listPath);
        if (!target || !rows.length) return;
        const full = tooMany(target.field, target.rows.length, rows.length);
        if (full) return report(`Not added: ${full}.`);
        const where = Math.min(at, target.rows.length);
        const change = insertRows(target.rows, where, rows);
        apply(listPath, change.list, change.map);
        selectedRef.current = `${listPath}.${where}`;
        select(selectedRef.current);
        const ids = new Set(rows.map((row) => row.id));
        offerUndo(done, () => {
          const now = listAt(listPath);
          if (now) {
            const out = removeRowsById(now.rows, ids);
            apply(listPath, out.list, out.map, parentOfRow(`${listPath}.${where}`));
          }
          undoAlso?.();
        });
      },
      splitText: (fieldPath) => {
        const rowPath = fieldPath.replace(/\.content$/, '');
        const row = rowOf(rowPath);
        const target = row ? listAt(row.list) : null;
        const block = row ? target?.rows[row.index] : undefined;
        const value = getIn(current(), fieldPath) as Data | undefined;
        if (!row || !target || block?.blockType !== 'contentSection' || !value) return;
        const [first, ...rest] = splitValue(value);
        if (!first || !rest.length) return;
        const full = tooMany(target.field, target.rows.length, rest.length);
        if (full) return report(`Not split: ${full}.`);
        const rows = rest.map((content): Data => ({
          ...newRow(schema, target.field, 'contentSection'),
          content,
          // Each new section starts with its H2: listed in the table of contents.
          includeTableContent: true,
        }));
        setValue(fieldPath, first);
        const change = insertRows(target.rows, row.index + 1, rows);
        apply(row.list, change.list, change.map);
        const ids = new Set(rows.map((each) => each.id));
        offerUndo(`Split into ${rows.length + 1} Content Sections.`, () => {
          const now = listAt(row.list);
          if (!now) return;
          const out = removeRowsById(now.rows, ids);
          apply(row.list, out.list, out.map, rowPath);
          // The section's own text again, wherever the section now is.
          const at = out.list.findIndex((each) => each.id === block.id);
          if (at !== -1) setValue(`${row.list}.${at}.content`, value);
        });
      },
      faqText: (fieldPath) => {
        const rowPath = fieldPath.replace(/\.content$/, '');
        const row = rowOf(rowPath);
        const block = row ? listAt(row.list)?.rows[row.index] : undefined;
        const value = getIn(current(), fieldPath) as Data | undefined;
        if (!row || block?.blockType !== 'contentSection' || !value) return;
        const made = faqValue(value);
        if (!made) return;
        setValue(fieldPath, made.value);
        offerUndo(`Made an FAQ block with ${made.questions} questions.`, () => {
          // The section's own text again, wherever the section now is.
          const at = listAt(row.list)?.rows.findIndex((each) => each.id === block.id) ?? -1;
          if (at !== -1) setValue(`${row.list}.${at}.content`, value);
        });
      },
      thingAt: (listPath, index) => {
        const target = listAt(listPath);
        const row = target?.rows[index];
        return target && row ? thingOf(target.field, structuredClone(row)) : null;
      },
      saveAs: (listPath, index) => {
        const target = listAt(listPath);
        const row = target?.rows[index];
        if (target && row) openSave?.(thingOf(target.field, structuredClone(row)));
      },
      liftable: (listPath, index) => liftPlace(schema, current(), listPath, index),
      lift: (listPath, index) => {
        const place = liftPlace(schema, current(), listPath, index);
        if (!place) return;
        if (!place.ok) return report(place.reason);
        const source = listAt(listPath);
        const row = source?.rows[index];
        if (!source || !row || !listAt('body')) return;
        const label = blockLabel(schema, place.blockType);
        // Out of the group first: the Article body stays before `place.at`, so neither path moves.
        const taken = removeRow(source.rows, index);
        apply(listPath, taken.list, taken.map);
        // The body as it is now: read before, it would still hold the block in its group.
        const body = listAt('body');
        if (!body) return;
        const placed = insertRow(body.rows, Math.min(place.at, body.rows.length), row);
        apply('body', placed.list, placed.map);
        selectedRef.current = `body.${Math.min(place.at, body.rows.length)}`;
        select(selectedRef.current);
        offerUndo(`Moved ${label} to Page sections.`, () => {
          const doc = current();
          const back = groupBlocksPath(doc, place.articleId, place.groupId);
          const now = listAt('body');
          const at = now?.rows.findIndex((each) => each.id === row.id) ?? -1;
          if (!back || !now || at === -1) {
            report(`${label} could not be put back: its section group is no longer on the page.`);
            return;
          }
          const out = removeRow(now.rows, at);
          apply('body', out.list, out.map);
          // The group's path again: taking the block out of the body may have moved it.
          const path = groupBlocksPath(current(), place.articleId, place.groupId);
          if (path) insert(path, index, out.removed);
        });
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
      text: {
        copy: (fieldPath, id) => {
          const block = textBlock(fieldPath, id);
          if (block) keep({ kind: 'block', block });
        },
        saveAs: (fieldPath, id) => {
          const block = textBlock(fieldPath, id);
          if (block) openSave?.({ kind: 'block', block: structuredClone(block) });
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
              result.before,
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
    openSave,
    chooseRow,
  ]);
}
