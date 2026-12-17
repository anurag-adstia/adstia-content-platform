/** A stored page path, normalized: "/" for the homepage, otherwise "/a/b" (no trailing slash). */
export const pagePath = (path: string | null | undefined): string | null => {
  if (!path?.trim()) return null;
  const trimmed = path.trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}` : '/';
};

/** Site path of a populated relationship value (a page or author document), or null if not populated. */
export const docPath = (doc: unknown): string | null =>
  doc && typeof doc === 'object' && 'path' in doc
    ? pagePath((doc as { path?: string | null }).path)
    : null;
