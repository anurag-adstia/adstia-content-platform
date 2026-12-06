/**
 * Cache tags shared by the web app (which tags its CMS reads) and the worker (which revalidates
 * them after a publish). Change them here only.
 */
export const CACHE_TAGS = {
  /** Domain → site lookups. */
  sites: 'sites',
  /** Every page, listing and sitemap read of one site. */
  site: (siteId: number | string) => `site:${siteId}`,
  /** A site's settings: navigation, organization, tracking. */
  nav: (siteId: number | string) => `nav:${siteId}`,
  /** A site's redirects. */
  redirects: (siteId: number | string) => `redirects:${siteId}`,
} as const;
