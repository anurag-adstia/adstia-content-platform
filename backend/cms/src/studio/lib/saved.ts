import type { StudioSchema } from '@adstia/sdk';

import type { CopiedThing } from '@/studio/lib/clipboard';

/**
 * Saved sections (studio-admin.md §19.2), as the editor and the Block library see them. Pure:
 * shared by the browser and the server.
 */

type Data = Record<string, unknown>;

/** A saved section in a list (its data is fetched only when it is inserted). */
export interface SavedSectionRow {
  id: number;
  name: string;
  kind: 'block' | 'row';
  /** For a block: its type. */
  blockType: string | null;
  /** For a row: the shape of the list it fits, and what one row is called. */
  listShape: string | null;
  listLabel: string | null;
  summary: string;
  savedBy: string | null;
  updatedAt: string;
  /** Whether the signed-in user may delete it (site-admins, or whoever saved it). */
  canDelete: boolean;
}

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every block inside `value` (in lists and in rich text), by type, not counting `value` itself. */
export function blocksInside(value: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  const walk = (node: unknown, top: boolean) => {
    if (Array.isArray(node)) return node.forEach((each) => walk(each, false));
    if (!isRecord(node)) return;
    if (!top && typeof node.blockType === 'string') {
      counts.set(node.blockType, (counts.get(node.blockType) ?? 0) + 1);
    }
    for (const child of Object.values(node)) walk(child, false);
  };
  walk(value, true);
  return counts;
}

/** What is inside, by block label, most first: "Content Section ×4, Carrier Cards". */
export function contentsOf(schema: StudioSchema, data: unknown): string {
  return [...blocksInside(data)]
    .map(([type, count]) => ({ label: schema.blocks[type]?.labels.singular ?? type, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map(({ label, count }) => (count > 1 ? `${label} ×${count}` : label))
    .join(', ');
}

/** A one-line summary of a thing being saved: "Section group · 6 blocks". */
export function summaryOf(schema: StudioSchema, thing: CopiedThing): string {
  const label =
    thing.kind === 'block'
      ? (schema.blocks[thing.block.blockType]?.labels.singular ?? thing.block.blockType)
      : thing.label;
  const inside = [...blocksInside(thing.kind === 'block' ? thing.block : thing.row).values()];
  const total = inside.reduce((sum, count) => sum + count, 0);
  return total ? `${label} · ${total} block${total === 1 ? '' : 's'} inside` : label;
}

/** A saved section's stored data as the thing it holds, or null when it is damaged. */
export function thingOfSaved(
  row: Pick<SavedSectionRow, 'kind' | 'listShape' | 'listLabel'>,
  data: unknown,
): CopiedThing | null {
  if (!isRecord(data)) return null;
  if (row.kind === 'block') {
    return typeof data.blockType === 'string'
      ? { kind: 'block', block: data as Data & { blockType: string } }
      : null;
  }
  return row.listShape
    ? { kind: 'row', row: data, shape: row.listShape, label: row.listLabel ?? 'Row' }
    : null;
}

/**
 * The saved sections that fit a list: blocks the list accepts, or rows of the same shape. Pure.
 * `search` matches the name.
 */
export function savedFor(
  saved: readonly SavedSectionRow[],
  list: { type: 'blocks'; blocks: readonly string[] } | { type: 'array'; shape: string },
  search = '',
): SavedSectionRow[] {
  const query = search.trim().toLowerCase();
  return saved
    .filter((row) =>
      list.type === 'blocks'
        ? row.kind === 'block' && row.blockType !== null && list.blocks.includes(row.blockType)
        : row.kind === 'row' && row.listShape === list.shape,
    )
    .filter((row) => !query || row.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** A saved section as the Block library shows it (§19.3). */
export interface LibrarySaved extends SavedSectionRow {
  /** The blocks inside, by label: "Content Section ×4, Carrier Cards". */
  contents: string;
  /** Where a copy can be added. */
  where: string[];
  /** False when its block type was removed, or no list of its shape is left. */
  insertable: boolean;
}

/**
 * The Block library's saved sections: each with its contents and where it fits. A block fits
 * where the library says its type can be added; a row fits a top-level list of the same shape.
 */
export function librarySaved(
  schema: StudioSchema,
  rows: readonly SavedSectionRow[],
  dataOf: (id: number) => unknown,
  placesOf: (blockType: string) => string[] | undefined,
  rowLists: readonly { label: string; shape: string }[],
): LibrarySaved[] {
  return rows.map((row) => {
    const where =
      row.kind === 'block'
        ? row.blockType && schema.blocks[row.blockType]
          ? (placesOf(row.blockType) ?? [])
          : []
        : rowLists.filter((list) => list.shape === row.listShape).map((list) => list.label);
    return {
      ...row,
      contents: contentsOf(schema, dataOf(row.id)),
      where,
      insertable: where.length > 0,
    };
  });
}
