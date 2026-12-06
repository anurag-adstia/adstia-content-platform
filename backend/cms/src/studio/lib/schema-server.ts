import 'server-only';

import type { StudioApi, StudioSchema } from '@adstia/sdk';

import { dataFields } from '@/studio/lib/selection';

/**
 * The studio schema, kept for a minute: it only changes with a CMS deploy, and every save checks
 * against it. Any signed-in editor may read it, so one copy serves everyone.
 */
let cached: { schema: StudioSchema; until: number } | undefined;

export async function getSchema(cms: StudioApi): Promise<StudioSchema> {
  if (cached && cached.until > Date.now()) return cached.schema;
  const schema = await cms.schema();
  cached = { schema, until: Date.now() + 60_000 };
  return schema;
}

/** Top-level page fields an editor may change: named, not system, hidden or read-only. */
export function editableTopLevel(schema: StudioSchema): Set<string> {
  return new Set(
    dataFields(schema.pages)
      .filter((field) => field.name && !field.system && !field.hidden && !field.readOnly)
      .map((field) => field.name!),
  );
}
