import type { SanitizedConfig } from 'payload';

const CELL = '/admin/StatusBadgeCell#StatusBadgeCell';

/**
 * Shows `_status` as a badge in every collection list. Payload adds `_status` while it sanitizes
 * the config (for collections with drafts), so the cell is attached afterwards: declaring the field
 * ourselves would be merged into Payload's, duplicating its options.
 */
export async function withStatusBadges(configPromise: Promise<SanitizedConfig>) {
  const config = await configPromise;
  for (const collection of config.collections) {
    for (const field of [...collection.fields, ...(collection.flattenedFields ?? [])]) {
      if ('name' in field && field.name === '_status' && field.type === 'select') {
        field.admin = {
          ...field.admin,
          components: { ...field.admin?.components, Cell: CELL },
        };
      }
    }
  }
  return config;
}
