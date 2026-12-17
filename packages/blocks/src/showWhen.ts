/**
 * When a field is shown, as data instead of a function, so every editor can apply it: Payload's
 * admin (through `showWhen()` in backend/cms) and the studio, which only gets JSON.
 *
 * A rule reads one value, from the whole document (`from: 'document'`, the default) or from the
 * field's siblings (`from: 'siblings'`), and tests it. `any` and `all` combine rules, `not` inverts one.
 */
export type ShowRule =
  | { field: string; from?: 'document' | 'siblings'; in: readonly unknown[] }
  | { field: string; from?: 'document' | 'siblings'; notIn: readonly unknown[] }
  | { field: string; from?: 'document' | 'siblings'; truthy: true }
  | { field: string; from?: 'document' | 'siblings'; falsy: true }
  | { field: string; from?: 'document' | 'siblings'; includes: unknown }
  | { any: readonly ShowRule[] }
  | { all: readonly ShowRule[] }
  | { not: ShowRule };

type Data = Record<string, unknown> | null | undefined;

/** Whether a field with this rule is shown, given the document and the field's siblings. */
export function evaluateShowRule(rule: ShowRule, data: Data, siblingData: Data): boolean {
  if ('any' in rule) return rule.any.some((item) => evaluateShowRule(item, data, siblingData));
  if ('not' in rule) return !evaluateShowRule(rule.not, data, siblingData);
  if ('all' in rule) return rule.all.every((item) => evaluateShowRule(item, data, siblingData));
  const value = (rule.from === 'siblings' ? siblingData : data)?.[rule.field];
  if ('in' in rule) return rule.in.includes(value);
  if ('notIn' in rule) return !rule.notIn.includes(value);
  if ('includes' in rule) return Array.isArray(value) && value.includes(rule.includes);
  // A list (blocks, array rows) counts when it has something in it.
  const truthy = Array.isArray(value) ? value.length > 0 : Boolean(value);
  return 'falsy' in rule ? !truthy : truthy;
}
