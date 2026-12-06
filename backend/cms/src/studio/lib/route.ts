import type { AdminViewServerProps } from 'payload';

/** Where the studio lives in Payload's admin (studio-in-admin.md §1). */
export const STUDIO = '/admin/studio';

/** The address after /admin/studio, as segments: /admin/studio/sites/a → ["sites", "a"]. */
export function studioSegments(props: Pick<AdminViewServerProps, 'params'>): string[] {
  const raw = props.params?.segments;
  const segments = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
  return segments[0] === 'studio' ? segments.slice(1).map(decodeURIComponent) : [];
}

/** The query string Payload passes to a view, as Next's searchParams shape. */
export const searchParamsOf = (props: { searchParams?: unknown }) =>
  (props.searchParams ?? {}) as Record<string, string | string[] | undefined>;
