import type { DocRef } from '@/studio/lib/docRef';

/**
 * Changes not saved yet, kept in this browser's storage until they are (studio.md §5,
 * milestone 6), so a crash, a closed laptop or a lost lock does not lose them.
 */

type Data = Record<string, unknown>;

/** Changes not saved yet, kept in this browser: when, and the top-level fields. */
export interface Backup {
  at: number;
  data: Data;
  /**
   * The page's `updatedAt` (from the server) the changes were made on. Absent in copies kept
   * before it was recorded.
   */
  base?: string;
}

/** Pages keep their first key (`…:unsaved:<id>`); other documents say their collection. */
export const backupKeyOf = (doc: DocRef | number) =>
  typeof doc === 'number' || doc.collection === 'pages'
    ? `adstia-studio:unsaved:${typeof doc === 'number' ? doc : doc.id}`
    : `adstia-studio:unsaved:${doc.collection}:${doc.id}`;

/** JSON with object keys sorted, so equal values compare equal whatever their key order. */
export const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item as Data).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : item,
  );

/**
 * Nothing to offer back: the copy holds what the page already has. A copy that differs is
 * offered even when the page was saved since (by another editor who took it over, say): only the
 * editor can tell whether it still matters, and savedSince says so. (Comparing the browser's
 * clock with the server's would drop changes on a computer whose clock is behind.) Older copies,
 * kept without `base`, keep the old rule: dropped when the page was saved after them.
 */
export function isStale(backup: Backup, page: Data): boolean {
  if (backup.base === undefined) {
    const savedAt = typeof page.updatedAt === 'string' ? Date.parse(page.updatedAt) : NaN;
    if (savedAt > backup.at) return true;
  }
  return Object.entries(backup.data).every(
    ([key, value]) => stable(value) === stable(page[key] ?? null),
  );
}

/** The page was saved after the changes in the copy were made (restoring them replaces that). */
export const savedSince = (backup: Backup, page: Data): boolean =>
  backup.base !== undefined && typeof page.updatedAt === 'string' && page.updatedAt !== backup.base;

export function readBackup(key: string): Backup | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null') as Backup | null;
    return parsed &&
      typeof parsed.at === 'number' &&
      typeof parsed.data === 'object' &&
      parsed.data &&
      (parsed.base === undefined || typeof parsed.base === 'string')
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function storeBackup(key: string, backup: Backup | null) {
  try {
    if (backup) localStorage.setItem(key, JSON.stringify(backup));
    else localStorage.removeItem(key);
  } catch {
    // Storage full or blocked: the beforeunload warning still applies.
  }
}
