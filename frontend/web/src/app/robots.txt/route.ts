import { getSite, getSiteOrigin, getSiteSettings } from '@/cms';
import { robotsTxt } from '@/lib/content/robots';

/**
 * robots.txt of the requesting site: the text from its SEO settings (Settings → Navigation &
 * tracking → SEO), or the default rules. Publishing the settings updates it within seconds.
 */
export async function GET() {
  const site = await getSite();
  if (!site) return new Response('Not found', { status: 404 });
  const [origin, settings] = await Promise.all([getSiteOrigin(), getSiteSettings()]);
  return new Response(robotsTxt(settings?.seo?.robotsTxt, origin), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
