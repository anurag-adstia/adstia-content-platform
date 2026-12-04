import type { Metadata } from "next";

import { SEO_CONFIG } from "@/lib/seo.config";
import { proxyImage } from "@/utils/proxyImage";

import { asMedia } from "./media";

/** SEO fields every page collection has (authors have none; they use their name). */
type SeoFields = {
  name: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  seoImage?: unknown;
  preventIndex?: boolean | null;
};

const DEFAULT_DESCRIPTION = "Find affordable plans for your needs";

/**
 * Page metadata for a CMS document. Same output as the Storyblok version in the page route,
 * except that an already absolute image URL (e.g. an SVG on R2) is no longer prefixed with the
 * site's host.
 */
export const buildPageMetadata = (
  doc: SeoFields,
  { host, canonical }: { host: string | null; canonical: string }
): Metadata => {
  const title = doc.metaTitle || doc.name;
  const description = doc.metaDescription || DEFAULT_DESCRIPTION;
  const media = asMedia(doc.seoImage);
  const image = proxyImage(media?.url);
  const imageUrl = image ? (/^https?:\/\//.test(image) ? image : `https://${host}${image}`) : null;
  const noIndex = doc.preventIndex === true;

  return {
    ...SEO_CONFIG,
    title,
    description,
    openGraph: {
      ...SEO_CONFIG.openGraph,
      title,
      description,
      images: imageUrl
        ? [{ url: imageUrl, alt: media?.alt || title }]
        : SEO_CONFIG.openGraph?.images,
    },
    twitter: {
      ...SEO_CONFIG.twitter,
      title,
      description,
      images: imageUrl ? [imageUrl] : SEO_CONFIG.twitter?.images,
    },
    robots: { index: !noIndex, follow: !noIndex },
    alternates: { canonical },
  };
};
