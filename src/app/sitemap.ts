import { MetadataRoute } from 'next';
import { getStoryblokApi, STORYBLOK_VERSION } from '@/lib/storyblok';

const SITE_URL = 'https://affordableplans.net';

// Slugs (or slug prefixes) to exclude from the sitemap.
// Supports exact matches and prefix matches (e.g. 'quiz/' excludes all quiz pages).
const SITEMAP_EXCLUDE: string[] = [
    'test',
    'get-quote',
    'authors/nikhil',
    'car-insurance/car-insurance-duplicate'
];

const isExcluded = (slug: string) =>
    SITEMAP_EXCLUDE.some((pattern) =>
        pattern.endsWith('/') ? slug.startsWith(pattern) : slug === pattern
    );

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const storyblokApi = getStoryblokApi();

    // Fetch all stories from Storyblok
    const { data } = await storyblokApi.get('cdn/stories', {
        version: STORYBLOK_VERSION as 'draft' | 'published',
        per_page: 100,
        excluding_fields: 'body,content',
    });

    const stories = data?.stories || [];

    // Map stories to sitemap entries (excluding blacklisted slugs)
    const storyUrls: MetadataRoute.Sitemap = stories
        .filter((story: any) => !isExcluded(story.full_slug))
        .map((story: any) => {
            const slug = story.full_slug === 'home' ? '' : story.full_slug;
            const lastModified = story.published_at || story.created_at;

            // Determine priority based on content type
            let priority = 0.7;
            let changeFrequency: 'daily' | 'weekly' | 'monthly' = 'weekly';

            if (story.full_slug === 'home' || slug === '') {
                priority = 1.0;
                changeFrequency = 'daily';
            } else if (story.content?.component === 'insurancePage') {
                priority = 0.9;
                changeFrequency = 'daily';
            } else if (story.content?.component === 'page') {
                priority = 0.8;
            } else if (story.content?.component === 'authorPage') {
                priority = 0.6;
                changeFrequency = 'monthly';
            }

            return {
                url: `${SITE_URL}/${slug}`.replace(/\/$/, ''),
                lastModified: new Date(lastModified),
                changeFrequency,
                priority,
            };
        });

    // Static pages that might not be in Storyblok
    const staticUrls: MetadataRoute.Sitemap = [
        {
            url: SITE_URL,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1.0,
        },
    ];

    // Combine and dedupe (prefer dynamic over static)
    const allUrls = [...storyUrls];

    // Add static URLs only if not already present
    staticUrls.forEach((staticUrl) => {
        if (!allUrls.some((url) => url.url === staticUrl.url)) {
            allUrls.push(staticUrl);
        }
    });

    return allUrls;
}
