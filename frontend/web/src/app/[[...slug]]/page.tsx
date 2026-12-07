import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { previewCollectionOf } from '@adstia/sdk';

import { getPageByPath, getSiteOrigin, getSiteSettings, requireSite } from '@/cms';
import { StudioBridge } from '@/components/studio/StudioBridge';
import { renderTemplate, type SearchParams } from '@/components/templates';
import { getEnv } from '@/env';
import { buildPageMetadata } from '@/lib/content/metadata';
import { pagePath } from '@/lib/content/paths';
import { collectBlockPaths } from '@/lib/studio/paths';
import { getPreview, getPreviewPage } from '@/lib/studio/preview';
import { studioRequest } from '@/lib/studio/store';
import { replaceShortcodes } from '@/utils/replaceShortcodes';

interface PageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<SearchParams>;
}

const pathOf = (slug: string[] | undefined) =>
  `/${(slug ?? []).map((segment) => decodeURIComponent(segment)).join('/')}`;

/**
 * The document to render: with a valid studio preview token, the latest draft of the token's
 * page or author (whatever the URL path, so renaming does not break the preview); otherwise the
 * published page at the path.
 */
async function load(path: string, query: SearchParams) {
  const preview = await getPreview(query);
  if (preview) {
    return {
      preview,
      match: await getPreviewPage(preview.token, previewCollectionOf(preview.claims)),
    };
  }
  return { preview: null, match: await getPageByPath(path) };
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const path = pathOf((await params).slug);
  const [site, { preview, match }, origin, settings] = await Promise.all([
    requireSite(),
    load(path, await searchParams),
    getSiteOrigin(),
    getSiteSettings(),
  ]);
  if (!match) return { title: 'Page not found' };

  const canonical = `${origin}${pagePath(match.doc.path) === '/' ? '/' : match.doc.path}`;
  const metadata = buildPageMetadata(replaceShortcodes(match.doc, {}), {
    siteName: site.name,
    origin,
    canonical,
    seo: settings?.seo,
  });
  // A draft is never indexed, whatever the page's own setting.
  return preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

/** Every CMS page: host → site (proxy.ts), path → page or author, then its template. */
export default async function Page({ params, searchParams }: PageProps) {
  const path = pathOf((await params).slug);
  const query = await searchParams;
  const { preview, match } = await load(path, query);
  if (!match) notFound();

  // Shortcodes ({{year}}, {{zip}}...) are filled in on every string of the document.
  const resolved = replaceShortcodes(match, query);
  // In a studio preview, blocks are marked with their paths (BlockRenderer reads this).
  if (preview) studioRequest().paths = collectBlockPaths(resolved.doc);
  const page = renderTemplate(resolved, query);
  if (!page) notFound();
  const studioOrigin = preview ? getEnv().STUDIO_ORIGIN : undefined;
  return (
    <>
      <main id="main-content">{page}</main>
      {preview && studioOrigin && (
        <StudioBridge studioOrigin={studioOrigin} pageId={preview.claims.pageId} />
      )}
    </>
  );
}
