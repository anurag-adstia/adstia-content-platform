/**
 * The site's robots.txt: the text from its SEO settings, or the default rules. Either way it
 * ends with the site's Sitemap line, unless the text already has one.
 */

/** SEO crawlers slowed down, as on the legacy site. */
const SLOWED_CRAWLERS = [
  'AhrefsBot',
  'AhrefsSiteAudit',
  'Caliperbot',
  'DotBot',
  'HubSpot',
  'MJ12bot',
  'rogerbot',
  'SemrushBot',
];

/**
 * The rules used when the settings leave robots.txt empty. Everything is crawlable, as on the
 * legacy site (images are served from /api/proxy-image). Same text Next's robots.ts produced.
 */
export const defaultRobotsTxt = (origin: string): string =>
  [
    'User-Agent: *',
    'Allow: /',
    '',
    ...SLOWED_CRAWLERS.map((agent) => `User-Agent: ${agent}`),
    'Crawl-delay: 5',
    '',
    `Host: ${origin}`,
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

const HAS_SITEMAP = /^\s*sitemap\s*:/im;

/** The robots.txt to serve for a site, from its settings' text (empty or missing: default). */
export function robotsTxt(custom: string | null | undefined, origin: string): string {
  const text = (custom ?? '').replace(/\r\n?/g, '\n').trim();
  if (!text) return defaultRobotsTxt(origin);
  return HAS_SITEMAP.test(text)
    ? `${text}\n`
    : `${text}\n\nSitemap: ${origin}/sitemap.xml\n`;
}
