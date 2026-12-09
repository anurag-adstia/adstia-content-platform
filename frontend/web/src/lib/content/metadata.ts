import type { Page } from '@adstia/types';
import type { Metadata } from 'next';

import { siteMetadata, type SiteSeo } from '@/lib/seo.config';
import { proxyImage } from '@/utils/proxyImage';

import { asMedia } from './media';
import { heroOf } from './pageParts';
import { richTextPlain } from './richText';

/** SEO fields every routable document has (the SEO tab), and the text a description falls back on. */
type SeoFields = {
  name: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  seoImage?: unknown;
  preventIndex?: boolean | null;
  /** Pages: the hero's subheading (from the body's Hero block, or the hero group). */
  heroSection?: { subheading?: string | null } | null;
  body?: Page['body'];
  /** Authors: the short bio (rich text). */
  shortBio?: unknown;
};

/** Search results show about this many characters of a title and of a description. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

/** Text cut to `max` characters at a word, with "…" when cut. */
export const snippet = (text: string | null | undefined, max = DESCRIPTION_MAX): string => {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
};

/**
 * The description of a document without its own: the page's hero subheading or the author's
 * short bio, so pages do not all share the site's default description.
 */
export const fallbackDescription = (doc: SeoFields): string =>
  snippet(heroOf(doc)?.subheading) || snippet(richTextPlain(doc.shortBio));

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
  const description =
    doc.metaDescription || fallbackDescription(doc) || defaults.description || undefined;
  // " | <site name>" is added by the layout's template only when the whole title still fits in
  // search results; a title already ending with the site name is kept as is.
  const branded =
    !endsWithSiteName(title, siteName) && `${title} | ${siteName}`.length <= TITLE_MAX;
  const media = asMedia(doc.seoImage);
  const image = proxyImage(media?.url);
  const imageUrl = image ? (/^https?:\/\//.test(image) ? image : `${origin}${image}`) : null;
  const noIndex = doc.preventIndex === true;

  return {
    ...defaults,
    title: branded ? title : { absolute: title },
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
