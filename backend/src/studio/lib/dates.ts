/**
 * Dates are edited and shown in UTC, and the field says so: editors work in several time zones,
 * and a page's dates must not shift with the browser. Day-only dates are stored as midnight UTC,
 * as the migrated content is.
 */

/** A stored ISO date → the value of an <input type="date"> or "datetime-local", in UTC. */
export function toInputValue(iso: unknown, dayOnly: boolean): string {
  if (typeof iso !== 'string' || !iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const text = date.toISOString();
  return dayOnly ? text.slice(0, 10) : text.slice(0, 16);
}

/** An input's value → the stored ISO date (null when cleared or not a date). */
export function fromInputValue(value: string, dayOnly: boolean): string | null {
  if (!value) return null;
  const iso = dayOnly ? `${value}T00:00:00.000Z` : `${value}:00.000Z`;
  const pattern = dayOnly ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (!pattern.test(value)) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) || date.toISOString() !== iso ? null : iso;
}
