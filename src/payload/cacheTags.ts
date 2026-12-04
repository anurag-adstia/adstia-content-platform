/**
 * Cache tags: the contract between the CMS and the site's data layer (src/cms).
 *
 * src/cms tags every cached read with these; the hooks in src/payload/hooks/revalidate.ts
 * invalidate them when content goes live, changes while live, or stops being live.
 *
 * Granularity is deliberately coarse. A page can show other documents (author bylines, media,
 * related-article cards, links to other pages), so a publish invalidates every cached page
 * lookup, and pages are re-read lazily on their next visit. At this site's size (hundreds of
 * pages, a few publishes a day) that costs little and cannot leave a stale page behind.
 * Revisit with per-document tags if the page count or publish rate grows by orders of magnitude.
 */
export const CACHE_TAGS = {
  /** Anything read from the page collections, authors or media. */
  pages: "cms:pages",
  /** One global, e.g. cms:global:site-navigation. */
  global: (slug: string) => `cms:global:${slug}`,
} as const;
