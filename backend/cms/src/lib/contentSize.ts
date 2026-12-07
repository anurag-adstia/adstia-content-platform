/**
 * Content size: how big a page's content is, in bytes of JSON (text, blocks and settings; images
 * count as their references, not their files). Calculated on every save (`setContentSize`) and
 * stored as `contentSize`, so lists can show and sort it. A folder's size is the total of the
 * pages under it, subfolders included (`folderContentSizes`).
 *
 * No server imports: the studio's list and the admin's cell format sizes with `formatBytes`.
 */

/** Top-level keys that are bookkeeping, not content. */
const NOT_CONTENT = new Set(['createdAt', 'updatedAt', 'contentSize']);

/**
 * The content without what is not content: bookkeeping, `id`s (rows and blocks get theirs when
 * saved) and empty values (a saved document lists every unset field as null). So a document
 * measures the same whether it is being saved or read back.
 */
function contentOf(value: unknown, top = false): unknown {
  if (Array.isArray(value)) {
    const items = value.map((item) => contentOf(item)).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'id' || (top && NOT_CONTENT.has(key))) continue;
      const kept = contentOf(child);
      if (kept !== undefined) out[key] = kept;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return value === null || value === undefined || value === '' ? undefined : value;
}

/** The size in bytes of a document's content (UTF-8 JSON). */
export function contentSizeOf(doc: Record<string, unknown>): number {
  const content = contentOf(doc, true);
  return content === undefined ? 0 : new TextEncoder().encode(JSON.stringify(content)).length;
}

/** 850 → "850 B", 18_432 → "18 KB", 2_400 → "2.3 KB", 1_250_000 → "1.2 MB"; no size → "—". */
export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${rounded} ${units[unit]}`;
}
