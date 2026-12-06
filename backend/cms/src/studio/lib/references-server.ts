import 'server-only';

import type { StudioSchema } from '@adstia/sdk';

import type { StudioCms } from '@/studio/lib/local';

import { infoOf, referenceKey, selectFor, type References } from '@/studio/lib/references';

/**
 * Names (and thumbnails) of referenced documents, read with the editor's access. Documents the
 * editor cannot read, or that are gone, are simply missing from the result.
 */
export async function lookupReferences(
  cms: StudioCms,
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
