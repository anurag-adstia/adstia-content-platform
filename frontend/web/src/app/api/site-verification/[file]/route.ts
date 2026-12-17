import { getSite, getSiteSettings } from '@/cms';

/**
 * Google's HTML-file site verification: /google<token>.html (rewritten here in next.config.ts)
 * answers "google-site-verification: <file>" for the files listed in the site's SEO settings.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const site = await getSite();
  const files = site ? ((await getSiteSettings())?.seo?.googleVerificationFiles ?? []) : [];
  if (!files.includes(file)) return new Response('Not found', { status: 404 });
  return new Response(`google-site-verification: ${file}`, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}
