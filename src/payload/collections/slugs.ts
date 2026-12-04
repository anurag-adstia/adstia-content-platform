/**
 * Collections whose documents are pages on the site (they have a URL in `fullSlug`).
 *
 * The order is the lookup priority when resolving a URL, and the order used by the
 * cross-collection URL uniqueness check. This is the single source of truth: live preview,
 * the page lookup and the URL hooks all read it.
 */
export const PAGE_COLLECTION_SLUGS = [
  "insurance-pages",
  "carrier-pages",
  "legal-pages",
  "pages",
  "authors",
] as const;

export type PageCollectionSlug = (typeof PAGE_COLLECTION_SLUGS)[number];

/** Sidebar groups in the admin navigation, in display order. */
export const ADMIN_GROUPS = {
  pages: "Pages",
  people: "People",
  media: "Media",
  site: "Site settings",
  admin: "Admin",
} as const;
