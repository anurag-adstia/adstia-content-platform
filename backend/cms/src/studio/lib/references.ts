import type { StudioCollection, StudioField, StudioSchema } from '@adstia/sdk';

/**
 * Documents the page points to (authors, media, pages…). Values are stored as ids (depth 0), so
 * the editor looks their names and thumbnails up separately, by "collection:id".
 */

type Data = Record<string, unknown>;

/** What the editor shows for a referenced document. */
export interface ReferenceInfo {
  label: string;
  /** A second line that tells same-named documents apart (a page's or author's path). */
  detail?: string;
  /** Media: the file's address, for a thumbnail. */
  url?: string;
  mimeType?: string;
}

export type References = Record<string, ReferenceInfo>;

export const referenceKey = (collection: string, id: string | number) => `${collection}:${id}`;

/** Fields read from a document of `collection` to show it. */
export const selectFor = (collection: StudioCollection) =>
  collection.upload
    ? [collection.useAsTitle, 'filename', 'url', 'mimeType', 'alt']
    : // Pages and authors have a path, which tells two documents with one name apart.
      [collection.useAsTitle, 'path'];

export const infoOf = (
  collection: StudioCollection,
  doc: Record<string, unknown>,
): ReferenceInfo => {
  const title = doc[collection.useAsTitle];
  const info: ReferenceInfo = {
    label:
      typeof title === 'string' && title
        ? title
        : `${collection.labels.singular} #${String(doc.id)}`,
  };
  if (typeof doc.path === 'string' && doc.path) info.detail = doc.path;
  if (collection.upload) {
    if (typeof doc.url === 'string') info.url = doc.url;
    if (typeof doc.mimeType === 'string') info.mimeType = doc.mimeType;
  }
  return info;
};

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isId = (value: unknown): value is string | number =>
  (typeof value === 'number' && Number.isFinite(value)) ||
  (typeof value === 'string' && value !== '');

/** One stored relationship value → (collection, id), for one or many collections. */
export function referenceOf(
  field: Pick<StudioField, 'relationTo'>,
  value: unknown,
): { collection: string; id: string | number } | null {
  if (Array.isArray(field.relationTo)) {
    // Polymorphic: { relationTo, value }.
    return isRecord(value) && typeof value.relationTo === 'string' && isId(value.value)
      ? { collection: value.relationTo, id: value.value }
      : null;
  }
  if (typeof field.relationTo !== 'string') return null;
  if (isId(value)) return { collection: field.relationTo, id: value };
  // A populated document (should not happen at depth 0, but is harmless).
  return isRecord(value) && isId(value.id) ? { collection: field.relationTo, id: value.id } : null;
}

/**
 * Every document the page's fields point to, grouped by collection. `fields` reads another
 * document's fields instead (an author, the site settings, a saved row).
 */
export function collectReferences(
  schema: StudioSchema,
  doc: Data,
  fields: StudioField[] = schema.pages,
): Map<string, Set<string | number>> {
  const found = new Map<string, Set<string | number>>();
  const add = (field: Pick<StudioField, 'relationTo'>, value: unknown) => {
    const reference = referenceOf(field, value);
    if (!reference) return;
    if (!found.has(reference.collection)) found.set(reference.collection, new Set());
    found.get(reference.collection)!.add(reference.id);
  };

  const walkFields = (fields: StudioField[], data: Data) => {
    for (const field of fields) {
      if (!field.name) {
        if (field.fields) walkFields(field.fields, data);
        for (const tab of field.tabs ?? []) {
          const value = tab.name ? data[tab.name] : data;
          if (isRecord(value)) walkFields(tab.fields, value);
        }
        continue;
      }
      if (field.system) continue;
      const value = data[field.name];
      switch (field.type) {
        case 'relationship':
        case 'upload':
          (Array.isArray(value) && field.hasMany ? value : [value]).forEach((item) =>
            add(field, item),
          );
          break;
        case 'group':
          if (isRecord(value)) walkFields(field.fields ?? [], value);
          break;
        case 'array':
          if (Array.isArray(value)) {
            value.forEach((row) => isRecord(row) && walkFields(field.fields ?? [], row));
          }
          break;
        case 'blocks':
          if (Array.isArray(value)) value.forEach(walkBlock);
          break;
        case 'richText':
          walkRichText(value);
          break;
      }
    }
  };
  const walkBlock = (row: unknown) => {
    if (!isRecord(row)) return;
    const block = schema.blocks[String(row.blockType)];
    if (block) walkFields(block.fields, row);
  };
  const walkRichText = (node: unknown) => {
    if (!isRecord(node)) return;
    if (isRecord(node.root)) return walkRichText(node.root);
    if (node.type === 'block') walkBlock(node.fields);
    // Links to pages of the site, and images, in the text (milestone 5 shows their names).
    if (node.type === 'link' && isRecord(node.fields) && isRecord(node.fields.doc)) {
      const { relationTo, value } = node.fields.doc;
      if (typeof relationTo === 'string') add({ relationTo }, value);
    }
    if (node.type === 'upload' && typeof node.relationTo === 'string') {
      add({ relationTo: node.relationTo }, node.value);
    }
    if (Array.isArray(node.children)) node.children.forEach(walkRichText);
  };

  walkFields(fields, doc);
  return found;
}
