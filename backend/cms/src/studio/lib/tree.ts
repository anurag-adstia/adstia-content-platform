import { evaluateShowRule } from '@adstia/blocks';
import type { StudioField, StudioSchema } from '@adstia/sdk';

import { embeddedBlocks, rowSummary } from '@/studio/lib/display';
import { rowOf } from '@/studio/lib/lists';
import { blockLabel, fieldLabel, resolveSelection } from '@/studio/lib/selection';
import { getIn } from '@/studio/lib/values';

/**
 * The page's structure for Layers (studio.md §8, milestone 4): every list shown on the page
 * (blocks and array fields alike) with its rows, and the blocks embedded in rich text. Groups
 * appear only when they contain a list. Hidden fields and fields whose show rule is false for
 * this page are left out, as in the fields panel.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export interface RowNode {
  kind: 'row';
  path: string;
  label: string;
  summary: string | null;
  /** Its list, for the row's controls. */
  list: { path: string; field: StudioField; index: number; length: number };
  children: TreeNode[];
}

export type TreeNode =
  | { kind: 'group'; path: string; label: string; children: TreeNode[] }
  | {
      kind: 'list';
      path: string;
      label: string;
      field: StudioField;
      rows: number;
      children: RowNode[];
    }
  | RowNode
  /** A block in rich text: selectable here, moved and deleted in the text (milestone 5). */
  | { kind: 'embedded'; path: string; label: string; summary: string | null; children: TreeNode[] };

const join = (base: string, name: string) => (base ? `${base}.${name}` : name);

export function buildTree(schema: StudioSchema, doc: Data): TreeNode[] {
  const shown = (field: Pick<StudioField, 'showWhen' | 'hidden'>, data: Data) =>
    !field.hidden && (!field.showWhen || evaluateShowRule(field.showWhen, doc, data));

  const walk = (fields: StudioField[], data: Data, base: string): TreeNode[] =>
    fields.flatMap((field): TreeNode[] => {
      if (!shown(field, data)) return [];
      if (!field.name) {
        // Layout (row, collapsible, tabs): its fields sit at this data level, or in a named tab.
        if (field.fields) return walk(field.fields, data, base);
        return (field.tabs ?? []).flatMap((tab) => {
          if (tab.showWhen && !evaluateShowRule(tab.showWhen, doc, data)) return [];
          if (!tab.name) return walk(tab.fields, data, base);
          const value = data[tab.name];
          const path = join(base, tab.name);
          const children = walk(tab.fields, isRecord(value) ? value : {}, path);
          return children.length
            ? [
                {
                  kind: 'group',
                  path,
                  label: tab.label ?? fieldLabel({ name: tab.name }),
                  children,
                },
              ]
            : [];
        });
      }
      const path = join(base, field.name);
      const value = data[field.name];
      switch (field.type) {
        case 'group': {
          const children = walk(field.fields ?? [], isRecord(value) ? value : {}, path);
          return children.length
            ? [{ kind: 'group', path, label: fieldLabel(field), children }]
            : [];
        }
        case 'array':
        case 'blocks': {
          const list = Array.isArray(value) ? value : [];
          const children = list.flatMap((row, index): RowNode[] => {
            if (!isRecord(row)) return [];
            const rowPath = `${path}.${index}`;
            const fields =
              field.type === 'blocks'
                ? (schema.blocks[String(row.blockType)]?.fields ?? [])
                : (field.fields ?? []);
            return [
              {
                kind: 'row',
                path: rowPath,
                label:
                  field.type === 'blocks'
                    ? blockLabel(schema, row.blockType)
                    : `${field.labels?.singular ?? fieldLabel(field)} ${index + 1}`,
                summary: rowSummary(fields, row),
                list: { path, field, index, length: list.length },
                children: walk(fields, row, rowPath),
              },
            ];
          });
          return [
            { kind: 'list', path, label: fieldLabel(field), field, rows: list.length, children },
          ];
        }
        case 'richText':
          return embeddedBlocks(value).map((block) => {
            const embeddedPath = `${path}#${block.id}`;
            const fields = schema.blocks[block.blockType]?.fields ?? [];
            return {
              kind: 'embedded',
              path: embeddedPath,
              label: blockLabel(schema, block.blockType),
              summary: rowSummary(fields, block.data),
              children: walk(fields, block.data, embeddedPath),
            };
          });
        default:
          return [];
      }
    });

  return walk(schema.pages, doc, '');
}

/** Every node of the tree, depth first. */
export function flatten(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

/** The field of the list at `path` ("sections", "sections.1.innerSection"), or null. */
export function listFieldAt(schema: StudioSchema, doc: Data, path: string): StudioField | null {
  const target = resolveSelection(schema, doc, path)?.target;
  if (target?.kind !== 'field' || target.fields.length !== 1 || target.fields[0] !== target.field) {
    return null;
  }
  const { field } = target;
  return field.type === 'array' || field.type === 'blocks' ? field : null;
}

export interface InsertPoint {
  list: string;
  at: number;
}

/**
 * Where the Blocks rail adds a block: after the selected block, or after the block that
 * contains the selection, or at the end of a selected blocks list. Null when the selection is
 * not in a blocks list (the editor then chooses a list).
 */
export function insertPointFor(
  schema: StudioSchema,
  doc: Data,
  selected: string | null,
): InsertPoint | null {
  if (selected === null) return null;
  const whole = listFieldAt(schema, doc, selected);
  if (whole?.type === 'blocks') {
    const rows = getIn(doc, selected);
    return { list: selected, at: Array.isArray(rows) ? rows.length : 0 };
  }
  let path = selected;
  while (path) {
    const row = rowOf(path);
    if (row && listFieldAt(schema, doc, row.list)?.type === 'blocks') {
      return { list: row.list, at: row.index + 1 };
    }
    const dot = path.lastIndexOf('.');
    path = dot === -1 ? '' : path.slice(0, dot);
  }
  return null;
}

/**
 * The page's own list around a nested one: adding inside a block (a Page Section's Inner
 * Section, an Article body's group) can also add to the page's top-level list, right after the
 * row it is in. Null when `listPath` is already a top-level list, or that list takes no blocks.
 */
export function outerPlace(
  schema: StudioSchema,
  doc: Data,
  listPath: string,
): { list: string; at: number; row: string } | null {
  const [top, index, ...rest] = listPath.split('.');
  if (!top || index === undefined || !/^\d+$/.test(index) || rest.length === 0) return null;
  if (listFieldAt(schema, doc, top)?.type !== 'blocks') return null;
  const rows = getIn(doc, top);
  if (!Array.isArray(rows) || Number(index) >= rows.length) return null;
  return { list: top, at: Number(index) + 1, row: `${top}.${index}` };
}

/** The blocks lists on the page, for choosing where the Blocks rail adds a block. */
export function blockLists(nodes: TreeNode[]): { path: string; label: string; rows: number }[] {
  const out: { path: string; label: string; rows: number }[] = [];
  const walk = (list: TreeNode[], trail: string[]) => {
    for (const node of list) {
      if (node.kind === 'list' && node.field.type === 'blocks') {
        out.push({ path: node.path, label: [...trail, node.label].join(' › '), rows: node.rows });
      }
      walk(node.children, node.kind === 'list' ? trail : [...trail, node.label]);
    }
  };
  walk(nodes, []);
  return out;
}
