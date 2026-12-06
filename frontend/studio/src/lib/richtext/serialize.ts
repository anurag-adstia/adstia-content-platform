import { createHeadlessEditor } from '@lexical/headless';

import { NODES } from './nodes';

/**
 * Loading rich text into the studio's editor and writing it back, without a browser: what the
 * round-trip check (studio.md §8, milestone 5) and the block-in-text operations use.
 */

type Data = Record<string, unknown>;

export function headlessEditor() {
  return createHeadlessEditor({
    namespace: 'studio-rich-text',
    nodes: NODES,
    onError: (error) => {
      throw error;
    },
  });
}

/** `value` loaded into the editor and serialized back. Throws on any node it does not know. */
export function roundTrip(value: Data): Data {
  const editor = headlessEditor();
  editor.setEditorState(editor.parseEditorState(JSON.stringify(value)));
  return editor.getEditorState().toJSON() as unknown as Data;
}

/** The first difference between two JSON values, as "path: a ≠ b", or null when equal. */
export function firstDifference(a: unknown, b: unknown, path = ''): string | null {
  if (Object.is(a, b)) return null;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return `${path || '(root)'}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return `${path}: array ≠ object`;
  const left = a as Data;
  const right = b as Data;
  // A key whose value is undefined does not exist once written as JSON.
  const keys = new Set(
    [...Object.keys(left), ...Object.keys(right)].filter(
      (key) => left[key] !== undefined || right[key] !== undefined,
    ),
  );
  for (const key of keys) {
    if (left[key] === undefined) return `${path}.${key}: missing ≠ ${JSON.stringify(right[key])}`;
    if (right[key] === undefined) return `${path}.${key}: ${JSON.stringify(left[key])} ≠ missing`;
    const found = firstDifference(left[key], right[key], `${path}.${key}`);
    if (found) return found;
  }
  return null;
}

/**
 * What Lexical (and so Payload's own editor) changes in some migrated text when it loads it,
 * none of which changes what the page shows. The round-trip compares after applying these to
 * both sides, and counts each so a new kind of change cannot hide among them:
 *
 * - `undefined` keys (dropped by JSON anyway);
 * - a paragraph's `textFormat` / `textStyle`: the format for the next character typed into it,
 *   which Lexical takes from its text; nothing renders it;
 * - neighbouring text runs with the same format, style, mode and detail: Lexical merges them;
 * - a paragraph inside a list item: Lexical moves its contents into the item (ListItemNode);
 * - a list item's `indent`: Lexical sets it to the item's nesting depth (the site renders
 *   nesting from the structure, not from this number);
 * - neighbouring lists of the same kind: Lexical makes them one list (ListNode), so eight
 *   one-item bullet lists in a row become one list of eight; their items' `value` is then
 *   renumbered by position, as Lexical does.
 */
export type Normalization =
  | 'undefined'
  | 'textFormat'
  | 'mergedText'
  | 'listItemParagraph'
  | 'listItemIndent'
  | 'mergedLists'
  | 'listItemValue';

export function normalizeRichText(value: unknown, seen?: Map<Normalization, number>): unknown {
  const count = (kind: Normalization) => seen?.set(kind, (seen.get(kind) ?? 0) + 1);
  const same = (a: Data, b: Data) =>
    a.type === 'text' &&
    b.type === 'text' &&
    a.format === b.format &&
    a.style === b.style &&
    a.mode === b.mode &&
    a.detail === b.detail;

  /** A list's items numbered by position, as Lexical keeps them. */
  const renumber = (list: Data): Data => ({
    ...list,
    children: (list.children as Data[]).map((item, index) => {
      if (item?.type !== 'listitem') return item;
      const value = Number(list.start ?? 1) + index;
      if (item.value === value) return item;
      count('listItemValue');
      return { ...item, value };
    }),
  });

  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== 'object') return node;
    const out: Data = {};
    for (const [key, item] of Object.entries(node as Data)) {
      if (item === undefined) {
        count('undefined');
        continue;
      }
      out[key] = key === 'children' ? item : walk(item);
    }
    if (out.type === 'paragraph') {
      if (out.textFormat || out.textStyle) count('textFormat');
      delete out.textFormat;
      delete out.textStyle;
    }
    if (out.type === 'listitem' && 'indent' in out) {
      if (out.indent) count('listItemIndent');
      delete out.indent;
    }
    if (Array.isArray(out.children)) {
      let children = (out.children as unknown[]).map(walk) as Data[];
      if (out.type === 'listitem' && children.some((child) => child?.type === 'paragraph')) {
        count('listItemParagraph');
        children = children.flatMap((child) =>
          child?.type === 'paragraph' ? ((child.children as Data[]) ?? []) : [child],
        );
      }
      const merged: Data[] = [];
      for (const child of children) {
        const last = merged.at(-1);
        if (last && same(last, child)) {
          count('mergedText');
          merged[merged.length - 1] = { ...last, text: `${last.text}${child.text}` };
        } else if (
          last?.type === 'list' &&
          child?.type === 'list' &&
          last.listType === child.listType &&
          last.tag === child.tag
        ) {
          count('mergedLists');
          merged[merged.length - 1] = renumber({
            ...last,
            children: [...(last.children as Data[]), ...(child.children as Data[])],
          });
        } else merged.push(child);
      }
      out.children = merged;
      if (out.type === 'list') return renumber(out);
    }
    return out;
  };
  return walk(value);
}

/** The round-trip of one value: null when it comes back as it went in (after the above). */
export function roundTripDifference(value: Data, seen?: Map<Normalization, number>): string | null {
  let back: Data;
  try {
    back = roundTrip(value);
  } catch (error) {
    return `cannot be loaded: ${error instanceof Error ? error.message : String(error)}`;
  }
  // What Lexical sets on the way out (a typing format, an indent) is counted from its output.
  const written = new Map<Normalization, number>();
  const difference = firstDifference(
    normalizeRichText(value, seen),
    normalizeRichText(back, written),
  );
  for (const kind of ['textFormat', 'listItemIndent'] as const) {
    const count = written.get(kind);
    if (count && seen) seen.set(kind, (seen.get(kind) ?? 0) + count);
  }
  return difference;
}

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isRichText = (value: unknown): value is Data =>
  isRecord(value) && isRecord(value.root) && value.root.type === 'root';

/**
 * Every rich-text value in a document, with where it is: the fields' own, and those inside
 * blocks embedded in other rich text (each gets its own editor when its block is selected).
 */
export function collectRichText(value: unknown, where: string): { where: string; value: Data }[] {
  const found: { where: string; value: Data }[] = [];
  const visit = (item: unknown, at: string) => {
    if (Array.isArray(item)) return item.forEach((entry, index) => visit(entry, `${at}.${index}`));
    if (!isRecord(item)) return;
    if (isRichText(item)) {
      found.push({ where: at, value: item });
      const nodes = (node: unknown) => {
        if (!isRecord(node)) return;
        if (node.type === 'block' && isRecord(node.fields)) {
          visit(node.fields, `${at}#${String(node.fields.id)}`);
        }
        if (Array.isArray(node.children)) node.children.forEach(nodes);
      };
      nodes(item.root);
      return;
    }
    for (const [key, entry] of Object.entries(item)) visit(entry, at ? `${at}.${key}` : key);
  };
  visit(value, where);
  return found;
}
