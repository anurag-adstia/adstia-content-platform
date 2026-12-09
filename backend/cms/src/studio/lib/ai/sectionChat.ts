/**
 * The AI chat for one section (docs/architecture/studio-ai.md §9): which block it is for, and
 * where that block is after rows move.
 */
import { rowOf } from '@/studio/lib/lists';
import { getIn } from '@/studio/lib/values';

/** "Content Section" → "Content Section 3" for the third row of its list: which one. */
export function numbered(path: string, label: string): string {
  const row = rowOf(path);
  return row ? `${label} ${row.index + 1}` : label;
}

/** The id of the row at a list path ("list.3"), or null (not a row, or no id). */
export function rowIdAt(doc: Record<string, unknown>, path: string): string | null {
  const row = rowOf(path);
  if (!row) return null;
  const value = getIn(doc, path) as { id?: unknown } | undefined;
  return typeof value?.id === 'string' ? value.id : null;
}

/** Where the row with `id` is now in the list of `path`, or null when it is gone. */
export function rowPathById(doc: Record<string, unknown>, path: string, id: string): string | null {
  const row = rowOf(path);
  if (!row) return path;
  const rows = getIn(doc, row.list);
  if (!Array.isArray(rows)) return null;
  const index = rows.findIndex((value) => (value as { id?: unknown } | null)?.id === id);
  return index === -1 ? null : `${row.list}.${index}`;
}
