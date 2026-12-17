/**
 * URL paths. Every page and author has a `path` that starts with "/" and has no trailing
 * slash ("/" is the homepage). Paths are unique per site.
 */

export const HOME_PATH = '/';
export const AUTHORS_BASE_PATH = '/authors';

/** Trims whitespace and leading/trailing slashes. Empty becomes null. */
export const normalizeSegment = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const segment = value.trim().replace(/^\/+|\/+$/g, '');
  return segment || null;
};

/** "Gap Insurance: What's Covered?" → "gap-insurance-whats-covered" */
export const slugify = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const slug = value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || null;
};

/** A slug is one URL segment: no whitespace and no "/". */
export const validateSlug = (value: unknown): true | string =>
  typeof value === 'string' && /[\s/]/.test(value.trim().replace(/^\/+|\/+$/g, ''))
    ? 'The slug is one URL segment: no spaces or "/". Use a folder for the path above it.'
    : true;

/** Joins a parent path ("" or "/a/b") and a slug into "/a/b/slug". */
export const joinPath = (parentPath: string | null | undefined, slug: string): string =>
  `${parentPath && parentPath !== HOME_PATH ? parentPath : ''}/${slug}`;

/**
 * Moves `path` from under `oldPrefix` to under `newPrefix`.
 * Returns null when `path` is not inside `oldPrefix`.
 */
export const rebasePath = (path: string, oldPrefix: string, newPrefix: string): string | null => {
  if (path === oldPrefix) return newPrefix;
  if (path.startsWith(`${oldPrefix}/`)) return newPrefix + path.slice(oldPrefix.length);
  return null;
};

/**
 * Normalizes a redirect source: leading slash, no trailing slash, no query or hash.
 * Returns null for anything that isn't a site-relative path.
 */
export const normalizeRedirectFrom = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const raw = value.trim().split(/[?#]/)[0] ?? '';
  if (!raw || /^[a-z]+:\/\//i.test(raw) || raw.startsWith('//')) return null;
  const path = `/${raw.replace(/^\/+|\/+$/g, '')}`;
  return path;
};
