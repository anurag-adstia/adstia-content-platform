import type { Metadata } from 'next';

import { siteMetadata, type SiteSeo } from '@/lib/seo.config';
import { proxyImage } from '@/utils/proxyImage';

import { asMedia } from './media';

/** SEO fields every routable document has (the SEO tab). */
type SeoFields = {
  name: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  seoImage?: unknown;
  preventIndex?: boolean | null;
};

/** "Car Insurance Quotes | Affordable Plans" ends with the site name (case and spacing ignored). */
export const endsWithSiteName = (title: string, siteName: string): boolean => {
  const name = siteName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return name !== '' && new RegExp(`[|\\-–—:]\\s*${name}\\s*$`, 'i').test(title);
};

/** Page metadata for a CMS document, on top of the site's defaults. */
export const buildPageMetadata = (
  doc: SeoFields,
  {
    siteName,
    origin,
    canonical,
    seo,
  }: { siteName: string; origin: string; canonical: string; seo?: SiteSeo | null },
): Metadata => {
  const defaults = siteMetadata({ name: siteName, origin, seo });
  const title = doc.metaTitle || doc.name;
  const description = doc.metaDescription || defaults.description || undefined;
  const media = asMedia(doc.seoImage);
  const image = proxyImage(media?.url);
  const imageUrl = image ? (/^https?:\/\//.test(image) ? image : `${origin}${image}`) : null;
  const noIndex = doc.preventIndex === true;

  return {
    ...defaults,
    // The layout's template appends " | <site name>"; a title that already ends with it is kept as is.
    title: endsWithSiteName(title, siteName) ? { absolute: title } : title,
    description,
    openGraph: {
      ...defaults.openGraph,
      title,
      description,
      url: canonical,
      images: imageUrl ? [{ url: imageUrl, alt: media?.alt || title }] : defaults.openGraph?.images,
    },
    twitter: {
      ...defaults.twitter,
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
    robots: { index: !noIndex, follow: !noIndex },
    alternates: { canonical },
  };
};
