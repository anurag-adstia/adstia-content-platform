import type { MetadataRoute } from 'next';

import { getSiteOrigin, getSitemapEntries } from '@/cms';

/** Published, indexable pages and authors of the requesting site. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, entries] = await Promise.all([getSiteOrigin(), getSitemapEntries()]);

  return entries.map((entry) => {
    const home = entry.path === '/';
    const article = entry.template === 'insurance' || entry.template === 'carrier';
    return {
      url: home ? `${origin}/` : `${origin}${entry.path}`,
      lastModified: new Date(entry.updatedAt),
      changeFrequency:
        home || article ? 'daily' : entry.collection === 'authors' ? 'monthly' : 'weekly',
      priority: home ? 1 : article ? 0.9 : entry.collection === 'authors' ? 0.6 : 0.8,
    };
  });
}
