import type { StudioField } from '@adstia/sdk';

import { fieldLabel } from './selection';

/**
 * The block's "Layout & style" section (studio-admin.md §27): the fields marked
 * `section: 'layoutStyle'` (the Layout collapsible, §25, and the Style group, §26) are drawn
 * together at the end of the block's fields. Pure.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const inLayoutStyle = (field: StudioField) => field.section === 'layoutStyle';

/** The value fields of a part, rows opened up, with the data they read from. */
export function partFields(part: StudioField, data: Data): { fields: StudioField[]; data: Data } {
  const open = (fields: StudioField[]): StudioField[] =>
    fields.flatMap((field) => (field.type === 'row' ? open(field.fields ?? []) : [field]));
  const value = part.type === 'group' && part.name ? data[part.name] : data;
  return { fields: open(part.fields ?? []), data: isRecord(value) ? value : {} };
}

/** What is set, for the section's header: "Columns Auto · Gap Large · #compare". Empty: "". */
export function layoutStyleSummary(parts: StudioField[], data: Data): string {
  const items: string[] = [];
  for (const part of parts) {
    const { fields, data: values } = partFields(part, data);
    for (const field of fields) {
      const value = field.name ? values[field.name] : undefined;
      if (typeof value !== 'string' || !value.trim()) continue;
      if (field.type === 'select') {
        const option = field.options?.find((item) => item.value === value);
        items.push(`${fieldLabel(field)} ${option?.label ?? value}`);
      } else if (field.name === 'anchor') {
        items.push(`#${value.trim().replace(/^#+/, '')}`);
      } else {
        items.push(`${fieldLabel(field)} ${value.trim()}`);
      }
    }
  }
  return items.join(' · ');
}
