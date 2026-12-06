import 'server-only';

import type { StudioApi, StudioCollection, StudioSchema } from '@adstia/sdk';

import { referenceKey, type ReferenceInfo, type References } from '@/studio/lib/references';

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

/**
 * Names (and thumbnails) of referenced documents, read with the editor's access. Documents the
 * editor cannot read, or that are gone, are simply missing from the result.
 */
export async function lookupReferences(
  cms: StudioApi,
  schema: StudioSchema,
  wanted: Map<string, Set<string | number>> | Record<string, (string | number)[]>,
): Promise<References> {
  const entries =
    wanted instanceof Map
      ? [...wanted].map(([key, ids]) => [key, [...ids]] as const)
      : Object.entries(wanted);
  const result: References = {};
  await Promise.all(
    entries.map(async ([slug, ids]) => {
      const collection = schema.collections[slug];
      if (!collection || ids.length === 0) return;
      const unique = [...new Set(ids)].slice(0, 200);
      const docs = await cms.findDocuments(slug, {
        where: { id: { in: unique } },
        select: selectFor(collection),
        limit: unique.length,
      });
      for (const doc of docs) result[referenceKey(slug, String(doc.id))] = infoOf(collection, doc);
    }),
  );
  return result;
}
