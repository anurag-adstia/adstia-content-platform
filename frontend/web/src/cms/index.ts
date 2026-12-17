/**
 * The web app's data layer: the only module that reads content, always through @adstia/sdk
 * (design D10). Server-only.
 */
export { CACHE_TAGS, getCms } from './client';
export {
  articleKey,
  getArticleSummaries,
  getListingSources,
  getPageByPath,
  getRedirects,
  getSiteSettings,
  getSitemapEntries,
  toPagePath,
  type ArticleSummary,
  type PageMatch,
  type SitemapEntry,
} from './queries';
export {
  findSiteByHost,
  getRequestHost,
  getSite,
  getSiteOrigin,
  hostnameOf,
  isLocalHost,
  requireSite,
} from './site';
