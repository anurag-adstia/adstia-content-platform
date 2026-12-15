import type { StudioSchema } from '@adstia/sdk';

import { copyBlock } from '@/studio/lib/lists';

/**
 * Blocks embedded in rich text, as data (studio.md §8, milestone 5): move, duplicate, delete
 * and put back. They always sit at the top level of the text (checked over the migrated
 * content), so they move among the text's top-level nodes: past the neighbouring paragraph,
 * heading, list or block. Each function returns a new value, or null when the block is not
 * there (the text changed meanwhile).
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const topLevel = (value: unknown): Data[] | null =>
  isRecord(value) && isRecord(value.root) && Array.isArray(value.root.children)
    ? (value.root.children as Data[])
    : null;

const withChildren = (value: unknown, children: Data[]): Data => {
  const record = value as Data;
  return { ...record, root: { ...(record.root as Data), children } };
};

/** Where the block `id` is among the text's top-level nodes, or -1. */
export function textBlockIndex(value: unknown, id: string): number {
  return (
    topLevel(value)?.findIndex(
      (node) => node.type === 'block' && isRecord(node.fields) && node.fields.id === id,
    ) ?? -1
  );
}

/** The node for a block with these fields, as Payload stores it. */
export const blockNode = (fields: Data): Data => ({
  type: 'block',
  fields,
  format: '',
  version: 2,
});

export function moveTextBlock(value: unknown, id: string, by: -1 | 1): Data | null {
  const children = topLevel(value);
  const from = textBlockIndex(value, id);
  const to = from + by;
  if (!children || from === -1 || to < 0 || to >= children.length) return null;
  const copy = [...children];
  [copy[from], copy[to]] = [copy[to]!, copy[from]!];
  return withChildren(value, copy);
}

/** A copy right after the block, with fresh ids throughout; and the copy's id. */
export function duplicateTextBlock(
  schema: StudioSchema,
  value: unknown,
  id: string,
): { value: Data; id: string } | null {
  const children = topLevel(value);
  const index = textBlockIndex(value, id);
  if (!children || index === -1) return null;
  const original = children[index]!;
  const fields = copyBlock(schema, original.fields as Data);
  const copy = [...children];
  copy.splice(index + 1, 0, { ...original, fields });
  return { value: withChildren(value, copy), id: String(fields.id) };
}

/**
 * The block taken out: the new value, and what Undo needs to put it back: its place, and the
 * node before it as JSON (`before`, null when it was first), to find that place again after the
 * text around it changed.
 */
export function removeTextBlock(
  value: unknown,
  id: string,
): { value: Data; index: number; node: Data; before: string | null } | null {
  const children = topLevel(value);
  const index = textBlockIndex(value, id);
  if (!children || index === -1) return null;
  return {
    value: withChildren(
      value,
      children.filter((_, other) => other !== index),
    ),
    index,
    node: children[index]!,
    before: index > 0 ? JSON.stringify(children[index - 1]) : null,
  };
}

/**
 * `node` put back: after the node that was before it, when that node is still there unchanged;
 * else at `index` (or at the end, if the text got shorter meanwhile). A block already back in
 * the text (⌘Z in the text did it) is not put back twice: the value stays as it is.
 */
export function restoreTextBlock(
  value: unknown,
  index: number,
  node: Data,
  before?: string | null,
): Data | null {
  const children = topLevel(value);
  if (!children) return null;
  const id = isRecord(node.fields) ? node.fields.id : undefined;
  if (typeof id === 'string' && textBlockIndex(value, id) !== -1) return value as Data;
  const copy = [...children];
  // `before`: undefined when not known; null when the block was first.
  const anchor =
    typeof before === 'string' ? copy.findIndex((child) => JSON.stringify(child) === before) : -1;
  const at = anchor !== -1 ? anchor + 1 : before === null ? 0 : Math.min(index, copy.length);
  copy.splice(at, 0, node);
  return withChildren(value, copy);
}
