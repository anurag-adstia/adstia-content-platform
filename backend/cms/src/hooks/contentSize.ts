import type { CollectionBeforeChangeHook, FieldHook } from 'payload';

import { contentSizeOf } from '../lib/contentSize';
import { drizzleFor } from '../lib/db';
import { folderContentSizes } from '../lib/folderSizes';

/**
 * Stores the page's content size on every save, drafts and autosaves included, so it always
 * matches the version it is saved with. An update may send only some fields: the rest are
 * taken from the document as it was.
 */
export const setContentSize: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  data.contentSize = contentSizeOf({ ...(originalDoc ?? {}), ...data });
  return data;
};

/**
 * A folder's size, for the folders list: read per folder, so the sizes of all the site's folders
 * are worked out once per request (one query) and shared. Only for signed-in users: the public
 * site reads folders with every page and has no use for it.
 */
export const folderSize: FieldHook = async ({ data, req }) => {
  if (!req.user) return null;
  const site = idOf(data?.site);
  const id = idOf(data?.id);
  if (site === null || id === null) return null;
  const key = `folderContentSizes:${site}`;
  const cache = req.context as Record<string, Promise<Map<number, number>> | undefined>;
  cache[key] ??= drizzleFor(req).then((db) => folderContentSizes(db, site));
  return (await cache[key]).get(id) ?? 0;
};

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id?: unknown }).id : value;
  return typeof id === 'number' ? id : typeof id === 'string' && id !== '' ? Number(id) : null;
};
