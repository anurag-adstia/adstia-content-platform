import type { MetadataRoute } from 'next';

import { getSiteOrigin } from '@/cms';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await getSiteOrigin();
  return {
    rules: [
      // Everything is crawlable, as on the legacy site: images are served from /api/proxy-image.
      { userAgent: '*', allow: '/' },
      // SEO crawlers: slowed down, as on the legacy site.
      {
        userAgent: [
          'AhrefsBot',
          'AhrefsSiteAudit',
          'Caliperbot',
          'DotBot',
          'HubSpot',
          'MJ12bot',
          'rogerbot',
          'SemrushBot',
        ],
        crawlDelay: 5,
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
