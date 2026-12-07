/**
 * The documents the studio's editor opens: pages, authors (shown in Content as the Authors
 * folder, studio-editor-in-content.md §7) and the site's settings (Settings, §8). Client-safe.
 */
export const EDITED_COLLECTIONS = ['pages', 'authors', 'site-settings'] as const;
export type EditedCollection = (typeof EDITED_COLLECTIONS)[number];

export interface DocRef {
  collection: EditedCollection;
  id: number;
}

/** A page by id alone, or a document of either collection. */
export type DocTarget = DocRef | number;

export const refOf = (target: DocTarget): DocRef =>
  typeof target === 'number' ? { collection: 'pages', id: target } : target;

/** A document reference from a client, checked; else null. Pure. */
export function docRefOf(value: unknown): DocRef | null {
  const target = typeof value === 'number' ? { collection: 'pages', id: value } : value;
  if (!target || typeof target !== 'object') return null;
  const { collection, id } = target as Record<string, unknown>;
  if (!EDITED_COLLECTIONS.includes(collection as EditedCollection)) return null;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null;
  return { collection: collection as EditedCollection, id };
}

/** "page", "author" or "site settings", for messages. */
export const nounOf = (ref: Pick<DocRef, 'collection'>) =>
  ref.collection === 'authors'
    ? 'author'
    : ref.collection === 'site-settings'
      ? 'site settings'
      : 'page';

/**
 * The schema the editor works with: its `pages` are the root fields of the edited document
 * (the page's, or the author's). The rest of the editor reads the root from there. Pure.
 */
export function schemaFor<T extends { pages: unknown; authors: unknown; siteSettings: unknown }>(
  schema: T,
  collection: EditedCollection,
): T {
  return { ...schema, pages: rootFieldsOf(schema, collection) };
}

/** The top-level fields of a collection the editor opens. Pure. */
export function rootFieldsOf<T extends { pages: unknown; authors: unknown; siteSettings: unknown }>(
  schema: T,
  collection: EditedCollection,
): T['pages'] {
  if (collection === 'authors') return schema.authors as T['pages'];
  if (collection === 'site-settings') return schema.siteSettings as T['pages'];
  return schema.pages;
}
