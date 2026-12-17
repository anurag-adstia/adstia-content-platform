import type { StudioField, StudioSchema } from '@adstia/sdk';

import { listShape } from '@/studio/lib/clipboard';
import { collectReferences } from '@/studio/lib/references';
import { dataFields } from '@/studio/lib/selection';

/**
 * Where a file of Assets is used (studio-admin.md §14.1), so it is never deleted blind. Media
 * are kept as ids, so a document uses a file when one of its upload fields, an image in its rich
 * text or a block inside that text points to it. Pure: the server reads the documents.
 */

type Data = Record<string, unknown>;

export type AssetUserKind = 'page' | 'author' | 'settings' | 'saved';

/** A document that shows the file. */
export interface AssetUser {
  kind: AssetUserKind;
  id: number;
  name: string;
  /** Pages and authors: the address; null for the others. */
  path: string | null;
  /** On the live site (its published row uses the file). */
  live: boolean;
  /** In its latest draft. */
  draft: boolean;
}

/** The two copies of a document the server reads: its latest draft and its stored row. */
export interface DocCopies {
  draft: Data | null;
  /** The stored row: the published document, or a never-published page's first save. */
  stored: Data | null;
}

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whether `doc`, read through `fields`, points to the media file `id`. */
export function usesMedia(
  schema: StudioSchema,
  fields: StudioField[],
  doc: Data | null,
  id: number,
): boolean {
  if (!doc) return false;
  const media = collectReferences(schema, doc, fields).get('media');
  return Boolean(media && [...media].some((value) => String(value) === String(id)));
}

/** The array field (anywhere in the schema) whose rows have `shape`, for a saved row. */
export function listOfShape(schema: StudioSchema, shape: string): StudioField | null {
  const seen = new Set<StudioField[]>();
  const search = (fields: StudioField[]): StudioField | null => {
    if (seen.has(fields)) return null;
    seen.add(fields);
    for (const field of dataFields(fields)) {
      if (field.type === 'array' && listShape(field) === shape) return field;
      if (field.fields && field.type !== 'blocks') {
        const found = search(field.fields);
        if (found) return found;
      }
    }
    return null;
  };
  return (
    search(schema.pages) ??
    Object.values(schema.blocks).reduce<StudioField | null>(
      (found, block) => found ?? search(block.fields),
      null,
    )
  );
}

/** Whether a saved section (a block, or a row of a list of `shape`) points to file `id`. */
export function savedUsesMedia(
  schema: StudioSchema,
  saved: { kind: string; listShape?: string | null; data: unknown },
  id: number,
): boolean {
  if (!isRecord(saved.data)) return false;
  if (saved.kind === 'block') {
    const field: StudioField = { name: 'block', type: 'blocks' } as StudioField;
    return usesMedia(schema, [field], { block: [saved.data] }, id);
  }
  const list = saved.listShape ? listOfShape(schema, saved.listShape) : null;
  return list ? usesMedia(schema, list.fields ?? [], saved.data, id) : false;
}

const nameOf = (doc: Data | null, fallback: string) => {
  const name = doc?.name ?? doc?.title;
  return typeof name === 'string' && name ? name : fallback;
};

/**
 * The documents among `docs` that use file `id`, each with where: the live site, the draft or
 * both. A stored row that is not published still counts as the draft's (it is not on the site).
 */
export function usersOf(
  schema: StudioSchema,
  kind: Exclude<AssetUserKind, 'saved'>,
  docs: Map<number, DocCopies>,
  id: number,
): AssetUser[] {
  const fields =
    kind === 'page' ? schema.pages : kind === 'author' ? schema.authors : schema.siteSettings;
  const label = kind === 'page' ? 'Page' : kind === 'author' ? 'Author' : 'Site settings';
  const users: AssetUser[] = [];
  for (const [docId, { draft, stored }] of docs) {
    const inStored = usesMedia(schema, fields, stored, id);
    const published = stored?._status === 'published' || (stored && !('_status' in stored));
    const live = Boolean(inStored && published);
    const inDraft = usesMedia(schema, fields, draft, id) || (inStored && !published);
    if (!live && !inDraft) continue;
    const doc = draft ?? stored;
    users.push({
      kind,
      id: docId,
      name: kind === 'settings' ? 'Site settings' : nameOf(doc, `${label} #${docId}`),
      path: kind === 'settings' ? null : typeof doc?.path === 'string' ? doc.path : null,
      live,
      draft: Boolean(inDraft),
    });
  }
  return users;
}

/** Order for the list: live pages first, then by kind and name. */
export function sortUsers(users: AssetUser[]): AssetUser[] {
  const kindOrder: Record<AssetUserKind, number> = { page: 0, author: 1, settings: 2, saved: 3 };
  return [...users].sort(
    (a, b) =>
      Number(b.live) - Number(a.live) ||
      kindOrder[a.kind] - kindOrder[b.kind] ||
      a.name.localeCompare(b.name),
  );
}

/** "Used on 3 live pages and 1 draft". */
export function usageSummary(users: AssetUser[]): string {
  if (users.length === 0) return 'Not used anywhere on this site.';
  const live = users.filter((user) => user.live).length;
  const drafts = users.length - live;
  const parts = [
    live ? `${live} live ${live === 1 ? 'place' : 'places'}` : '',
    drafts
      ? `${drafts} ${drafts === 1 ? 'draft or saved section' : 'drafts or saved sections'}`
      : '',
  ].filter(Boolean);
  return `Used in ${parts.join(' and ')}.`;
}

/** The confirmation a delete of a file in use needs: its name, typed exactly. */
export const confirmsDelete = (filename: string, typed: string | null | undefined) =>
  typeof typed === 'string' && typed.trim() === filename;
