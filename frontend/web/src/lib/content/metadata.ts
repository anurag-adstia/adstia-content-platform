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
    title,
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
