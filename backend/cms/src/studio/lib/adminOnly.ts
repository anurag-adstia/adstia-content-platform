import type { StudioField } from '@adstia/sdk';

/**
 * Fields only site admins may change (`adminOnly`, such as a page's head code): Payload ignores
 * what anyone else sends for them, so the studio shows them read-only, saying who can change them.
 */

export const ADMIN_ONLY_NOTE = 'Only site admins can change this.';

/** The fields with every admin-only one read-only, at any depth. */
export function lockAdminOnly(fields: StudioField[]): StudioField[] {
  return fields.map((field) => {
    let out = field;
    if (field.adminOnly) {
      out = {
        ...field,
        readOnly: true,
        description: field.description
          ? `${field.description} ${ADMIN_ONLY_NOTE}`
          : ADMIN_ONLY_NOTE,
      };
    }
    if (field.fields) out = { ...out, fields: lockAdminOnly(field.fields) };
    if (field.tabs) {
      out = {
        ...out,
        tabs: field.tabs.map((tab) => ({ ...tab, fields: lockAdminOnly(tab.fields) })),
      };
    }
    return out;
  });
}
