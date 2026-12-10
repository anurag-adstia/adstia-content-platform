import type { StudioField } from '@adstia/sdk';

/**
 * Checks the studio makes as the editor types (studio.md §3.2). Payload checks everything again
 * when publishing; these only make problems visible early. They never stop a draft from saving.
 */

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

/** What is wrong with a field's value, or null. `touched`: the editor has changed it. */
export function checkField(field: StudioField, value: unknown, touched: boolean): string | null {
  if (isEmpty(value)) {
    return field.required && touched && field.type !== 'checkbox' ? 'Required.' : null;
  }
  const many = Array.isArray(value) ? value : [value];
  if ((field.type === 'text' || field.type === 'textarea') && typeof many[0] === 'string') {
    for (const item of many as string[]) {
      if (field.minLength !== undefined && item.length < field.minLength) {
        return `At least ${field.minLength} characters (now ${item.length}).`;
      }
      if (field.maxLength !== undefined && item.length > field.maxLength) {
        return `At most ${field.maxLength} characters (now ${item.length}).`;
      }
    }
  }
  if (field.type === 'number') {
    for (const item of many) {
      if (typeof item !== 'number' || !Number.isFinite(item)) return 'Enter a number.';
      if (field.min !== undefined && item < field.min) return `At least ${field.min}.`;
      if (field.max !== undefined && item > field.max) return `At most ${field.max}.`;
    }
  }
  return null;
}
