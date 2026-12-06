/**
 * Serializes nested query values the way Payload's REST API reads them (qs bracket syntax):
 * `{ where: { path: { equals: '/' } } }` → `where[path][equals]=%2F`. Arrays use indexes.
 */
export function toQueryString(params: Record<string, unknown>): string {
  const parts: string[] = [];
  const walk = (prefix: string, value: unknown) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(`${prefix}[${index}]`, item));
    } else if (typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) walk(`${prefix}[${key}]`, item);
    } else {
      parts.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`);
    }
  };
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const [inner, item] of Object.entries(value)) walk(`${key}[${inner}]`, item);
    } else {
      walk(key, value);
    }
  }
  return parts.join('&');
}
