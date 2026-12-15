import type { BlockTools, StudioSchema } from '@adstia/sdk';

import { cannotAdd, rowOf, saveable } from './lists';
import { textBlockIndex } from './richtext/blocks';
import type { Crumb } from './selection';
import { listFieldAt } from './tree';
import { getIn } from './values';

/**
 * The bar on the selected block in the preview (studio-admin.md §24): what it offers for the
 * selected path, with the same rules as the row's ⋯ menu. Pure.
 */
export function blockTools(
  schema: StudioSchema,
  doc: Record<string, unknown>,
  path: string | null,
  crumbs: readonly Crumb[],
  /** Why the copied thing cannot be pasted into a list, or null (ListActions.pasteProblem). */
  pasteProblem: (listPath: string) => string | null,
): BlockTools | null {
  if (path === null) return null;
  const here = crumbs.at(-1);
  if (!here || here.path !== path) return null;
  const parentCrumb = crumbs.at(-2);
  const base = { path, label: here.label, parent: parentCrumb ? parentCrumb.label : null };

  // A block in rich text: "<text path>#<block id>".
  const inText = textBlockAt(path);
  if (inText) {
    const value = getIn(doc, inText.field);
    const index = textBlockIndex(value, inText.id);
    if (index === -1) return { ...base, actions: {} };
    const count = (value as { root: { children: unknown[] } }).root.children.length;
    return {
      ...base,
      actions: {
        up: index > 0 || 'Already first',
        down: index < count - 1 || 'Already last',
        duplicate: true,
        copy: true,
        save: true,
        delete: true,
      },
    };
  }

  // A row of a list: a block, or an array row such as a Section group.
  const row = rowOf(path);
  const field = row && listFieldAt(schema, doc, row.list);
  if (!row || !field) return { ...base, actions: {} };
  const rows = getIn(doc, row.list);
  const length = Array.isArray(rows) ? rows.length : 0;
  return {
    ...base,
    actions: {
      up: row.index > 0 || 'Already first',
      down: row.index < length - 1 || 'Already last',
      duplicate: cannotAdd(field, length) ?? true,
      copy: true,
      paste: pasteProblem(row.list) ?? true,
      ...(saveable({ field, listPath: row.list }) && { save: true as const }),
      delete: true,
    },
  };
}

/**
 * The text field and id of a block in rich text, when `path` is one ("body.2.text#abc"); null
 * for anything else, a row inside such a block too ("body.2.text#abc.items.1": a row of a list).
 */
export function textBlockAt(path: string): { field: string; id: string } | null {
  const hash = path.lastIndexOf('#');
  if (hash <= 0 || hash < path.lastIndexOf('.')) return null;
  return { field: path.slice(0, hash), id: path.slice(hash + 1) };
}
