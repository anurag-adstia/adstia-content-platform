import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getPageByPath, getSiteOrigin, getSiteSettings, requireSite } from '@/cms';
import { renderTemplate, type SearchParams } from '@/components/templates';
import { buildPageMetadata } from '@/lib/content/metadata';
import { pagePath } from '@/lib/content/paths';
import { replaceShortcodes } from '@/utils/replaceShortcodes';

interface PageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<SearchParams>;
}

const pathOf = (slug: string[] | undefined) =>
  `/${(slug ?? []).map((segment) => decodeURIComponent(segment)).join('/')}`;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const path = pathOf((await params).slug);
  const [site, match, origin, settings] = await Promise.all([
    requireSite(),
    getPageByPath(path),
    getSiteOrigin(),
    getSiteSettings(),
  ]);
  if (!match) return { title: 'Page not found' };

  const canonical = `${origin}${pagePath(match.doc.path) === '/' ? '/' : match.doc.path}`;
  return buildPageMetadata(replaceShortcodes(match.doc, {}), {
    siteName: site.name,
    origin,
    canonical,
    seo: settings?.seo,
  });
}

/** Every CMS page: host → site (proxy.ts), path → page or author, then its template. */
export default async function Page({ params, searchParams }: PageProps) {
  const path = pathOf((await params).slug);
  const query = await searchParams;
  const match = await getPageByPath(path);
  if (!match) notFound();

  // Shortcodes ({{year}}, {{zip}}...) are filled in on every string of the document.
  const page = renderTemplate(replaceShortcodes(match, query), query);
  if (!page) notFound();
  return <main id="main-content">{page}</main>;
}
