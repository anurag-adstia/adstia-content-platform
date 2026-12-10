import 'server-only';

import type { StudioSchema } from '@adstia/sdk';

import type { StudioCms } from '@/studio/lib/local';
import { rootFieldsOf, type EditedCollection } from '@/studio/lib/docRef';
import { dataFields } from '@/studio/lib/selection';

/**
 * The studio schema. It is built from the CMS's config once per process (it only changes with a
 * deploy), and any signed-in editor may read it.
 */
export const getSchema = (cms: StudioCms): Promise<StudioSchema> => cms.schema();

/** Top-level fields an editor may change: named, not system, hidden or read-only. */
export function editableTopLevel(
  schema: StudioSchema,
  collection: EditedCollection = 'pages',
): Set<string> {
  return new Set(
    dataFields(rootFieldsOf(schema, collection))
      .filter((field) => field.name && !field.system && !field.hidden && !field.readOnly)
      .map((field) => field.name!),
  );
}
