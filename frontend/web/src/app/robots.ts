import type { MetadataRoute } from 'next';

import { getSiteOrigin } from '@/cms';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await getSiteOrigin();
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/'] },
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
        allow: '/',
        crawlDelay: 5,
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
