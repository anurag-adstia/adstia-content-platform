import type { StudioField, StudioSchema } from '@adstia/sdk';

import { dataFields } from '@/studio/lib/selection';

/**
 * Adding, moving, duplicating and removing rows of a list: a blocks field or an array field
 * (docs/architecture/studio.md §8, milestone 4). Every function returns a new list and leaves the
 * one it was given alone; `IndexMap` says where each old row went, so whatever refers to rows by
 * path (the selection, touched fields, Payload's errors) can follow its row.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Old index → new index, or null when that row is gone. */
export type IndexMap = (index: number) => number | null;

export interface ListChange {
  list: Data[];
  map: IndexMap;
}

/** A row id in the shape Payload makes (24 hex characters), made in the browser. */
export function newId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The values a fresh row (or group) starts with: defaults, empty lists, empty groups. */
function defaultsOf(fields: StudioField[]): Data {
  const data: Data = {};
  for (const field of dataFields(fields)) {
    if (!field.name || field.system) continue;
    if (field.type === 'group') data[field.name] = defaultsOf(field.fields ?? []);
    else if (field.type === 'array' || field.type === 'blocks') data[field.name] = [];
    else if (field.defaultValue !== undefined)
      data[field.name] = structuredClone(field.defaultValue);
  }
  return data;
}

/**
 * A new row for `list`: a block of `blockType` for a blocks field, else an array row. Required
 * fields may stay empty: drafts save anyway, and publishing reports them.
 */
export function newRow(schema: StudioSchema, list: StudioField, blockType?: string): Data {
  if (list.type === 'blocks') {
    const block = blockType ? schema.blocks[blockType] : undefined;
    if (!block || !list.blocks?.includes(block.slug)) {
      throw new Error(`"${blockType}" is not allowed in "${list.name}"`);
    }
    return { ...defaultsOf(block.fields), id: newId(), blockType: block.slug };
  }
  return { ...defaultsOf(list.fields ?? []), id: newId() };
}

/**
 * A fresh block of `blockType` from its defaults, wherever it goes (a blocks field, or a
 * rich-text field's embedded blocks): the caller checks the place accepts it. Undefined for a
 * block the schema does not have.
 */
export function newBlock(schema: StudioSchema, blockType: string): Data | undefined {
  const block = schema.blocks[blockType];
  return block ? { ...defaultsOf(block.fields), id: newId(), blockType: block.slug } : undefined;
}

/** Lexical nodes that carry a block: their `fields` is the block's data. */
const isBlockNode = (node: Data) =>
  (node.type === 'block' || node.type === 'inlineBlock') && isRecord(node.fields);

function renewRichText(schema: StudioSchema, value: unknown): unknown {
  const walk = (node: unknown): unknown => {
    if (!isRecord(node)) return node;
    let next = node;
    if (isBlockNode(node)) {
      const fields = node.fields as Data;
      const block = schema.blocks[String(fields.blockType)];
      next = {
        ...node,
        fields: { ...renewIn(schema, block?.fields ?? [], fields), id: newId() },
      };
    }
    return Array.isArray(next.children) ? { ...next, children: next.children.map(walk) } : next;
  };
  return isRecord(value) && isRecord(value.root) ? { ...value, root: walk(value.root) } : value;
}

/** A copy of `data` with a fresh id on every row inside it (nested lists and blocks in text). */
function renewIn(schema: StudioSchema, fields: StudioField[], data: Data): Data {
  const copy: Data = { ...data };
  for (const field of dataFields(fields)) {
    if (!field.name) continue;
    const value = data[field.name];
    if (field.type === 'group' && isRecord(value)) {
      copy[field.name] = renewIn(schema, field.fields ?? [], value);
    } else if ((field.type === 'array' || field.type === 'blocks') && Array.isArray(value)) {
      copy[field.name] = value.map((row) => (isRecord(row) ? renewRow(schema, field, row) : row));
    } else if (field.type === 'richText') {
      copy[field.name] = renewRichText(schema, value);
    }
  }
  return copy;
}

/**
 * A copy of a page's fields (some top-level keys of it) with fresh ids on every row inside:
 * for a new page made from another's data (AI template fill), as Payload's duplicate does.
 */
export function copyPageFields(schema: StudioSchema, data: Data): Data {
  const copy = renewIn(schema, schema.pages, structuredClone(data));
  // Only the keys given: renewIn visits every page field.
  return Object.fromEntries(Object.keys(data).map((key) => [key, copy[key]]));
}

/** A copy of a block's data with fresh ids on it and on every row inside it. */
export function copyBlock(schema: StudioSchema, block: Data): Data {
  const fields = schema.blocks[String(block.blockType)]?.fields ?? [];
  return { ...renewIn(schema, fields, structuredClone(block)), id: newId() };
}

/** A copy of a row of `list` (a block, or an array row) with fresh ids throughout. */
export function copyRow(schema: StudioSchema, list: StudioField, row: Data): Data {
  return renewRow(schema, list, row);
}

function renewRow(schema: StudioSchema, list: StudioField, row: Data): Data {
  const fields =
    list.type === 'blocks'
      ? (schema.blocks[String(row.blockType)]?.fields ?? [])
      : (list.fields ?? []);
  return { ...renewIn(schema, fields, structuredClone(row)), id: newId() };
}

const check = (list: Data[], index: number, end = list.length - 1) => {
  if (!Number.isInteger(index) || index < 0 || index > end) {
    throw new Error(`No row ${index} in a list of ${list.length}`);
  }
};

/** `row` inserted at `at` (0 … length). */
export function insertRow(list: Data[], at: number, row: Data): ListChange {
  check(list, at, list.length);
  return {
    list: [...list.slice(0, at), row, ...list.slice(at)],
    map: (index) => (index >= at ? index + 1 : index),
  };
}

/** `rows` inserted together at `at` (0 … length), in their order. */
export function insertRows(list: Data[], at: number, rows: Data[]): ListChange {
  check(list, at, list.length);
  return {
    list: [...list.slice(0, at), ...rows, ...list.slice(at)],
    map: (index) => (index >= at ? index + rows.length : index),
  };
}

/** The rows whose ids are in `ids` taken out. */
export function removeRowsById(list: Data[], ids: ReadonlySet<unknown>): ListChange {
  const kept: number[] = [];
  list.forEach((row, index) => {
    if (!ids.has(row.id)) kept.push(index);
  });
  const next = new Map(kept.map((old, index) => [old, index]));
  return { list: kept.map((index) => list[index]!), map: (index) => next.get(index) ?? null };
}

/** The row at `from` moved so that it ends up at `to`. */
export function moveRow(list: Data[], from: number, to: number): ListChange {
  check(list, from);
  check(list, to);
  const copy = [...list];
  const [row] = copy.splice(from, 1);
  copy.splice(to, 0, row!);
  return {
    list: copy,
    map: (index) => {
      if (index === from) return to;
      if (from < to && index > from && index <= to) return index - 1;
      if (to < from && index >= to && index < from) return index + 1;
      return index;
    },
  };
}

/** A copy of the row at `index`, with fresh ids throughout, right after it. */
export function duplicateRow(
  schema: StudioSchema,
  field: StudioField,
  list: Data[],
  index: number,
): ListChange {
  check(list, index);
  return insertRow(list, index + 1, renewRow(schema, field, list[index]!));
}

/** The row at `index` taken out. */
export function removeRow(list: Data[], index: number): ListChange & { removed: Data } {
  check(list, index);
  return {
    list: list.filter((_, i) => i !== index),
    removed: list[index]!,
    map: (i) => (i === index ? null : i > index ? i - 1 : i),
  };
}

/**
 * A path after a change to the list at `listPath`: a path into a row of that list follows the
 * row; null when the row is gone. Other paths are unchanged.
 */
export function remapPath(path: string, listPath: string, map: IndexMap): string | null {
  const prefix = `${listPath}.`;
  if (!path.startsWith(prefix)) return path;
  const rest = path.slice(prefix.length);
  const dot = rest.indexOf('.');
  const head = dot === -1 ? rest : rest.slice(0, dot);
  if (!/^(0|[1-9]\d*)$/.test(head)) return path;
  const next = map(Number(head));
  if (next === null) return null;
  return `${prefix}${next}${dot === -1 ? '' : rest.slice(dot)}`;
}

/** A row's list and index: "a.2.b.3" → { list: "a.2.b", index: 3 }; null if not a row. */
export function rowOf(path: string): { list: string; index: number } | null {
  const match = /^(.+)\.(0|[1-9]\d*)$/.exec(path);
  if (!match || match[1]!.endsWith('#')) return null;
  return { list: match[1]!, index: Number(match[2]) };
}

/**
 * Where to go when the row at `path` is deleted: what contains its list ("a.2.b.3" → "a.2"),
 * or the page (null).
 */
export function parentOfRow(path: string): string | null {
  const row = rowOf(path);
  if (!row) return null;
  const dot = row.list.lastIndexOf('.');
  return dot === -1 ? null : row.list.slice(0, dot);
}

/** Rows that can be saved as sections (§19.2): blocks, and rows of a top-level list. */
export const saveable = ({ field, listPath }: { field: StudioField; listPath: string }) =>
  field.type === 'blocks' || !listPath.includes('.');

/** The blocks that may be added to a blocks field (its page type's, else all it accepts). */
export const addableBlocks = (field: { blocks?: string[]; addable?: string[] }): string[] =>
  field.addable ?? field.blocks ?? [];

/** Why a row cannot be added to this list now, or null when it can. */
export function cannotAdd(field: StudioField, length: number): string | null {
  return field.maxRows !== undefined && length >= field.maxRows
    ? `At most ${field.maxRows} ${field.maxRows === 1 ? 'row' : 'rows'}`
    : null;
}

/**
 * The ids of the rows a path goes through ("body.2.groups.0.contentSection" → the ids of
 * body.2 and body.2.groups.0), joined: the same string later means the path still leads to
 * the same list (rows moved meanwhile change it).
 */
export function rowIdsAlong(doc: Data, path: string): string {
  const ids: string[] = [];
  let node: unknown = doc;
  for (const part of path.split('.')) {
    node = isRecord(node) || Array.isArray(node) ? (node as Data)[part] : undefined;
    if (/^\d+$/.test(part)) ids.push(isRecord(node) ? String(node.id ?? '?') : '-');
  }
  return ids.join('/');
}

/**
 * A path with each row's index written as its id ("body.@a1.items.@x9"): the same row keeps
 * the same key when rows move. A row without an id keeps its index.
 */
export function rowKey(doc: Data, path: string): string {
  let node: unknown = doc;
  return path
    .split('.')
    .map((part) => {
      node = isRecord(node) || Array.isArray(node) ? (node as Data)[part] : undefined;
      return /^\d+$/.test(part) && isRecord(node) && typeof node.id === 'string'
        ? `@${node.id}`
        : part;
    })
    .join('.');
}
