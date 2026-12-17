import type { Metadata } from 'next';

/** Site-wide SEO settings (site-settings → SEO). */
export interface SiteSeo {
  twitterHandle?: string | null;
  googleSiteVerification?: string | null;
}

/** Default metadata of a site; pages override title, description, images and robots. */
export const siteMetadata = ({
  name,
  origin,
  seo,
}: {
  name: string;
  origin: string;
  seo?: SiteSeo | null;
}): Metadata => ({
  metadataBase: new URL(origin),
  title: { default: name, template: `%s | ${name}` },
  description: `Find ${name.toLowerCase()} for your needs`,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: `${origin}/`,
    siteName: name,
    images: [{ url: `${origin}/og-image.jpg`, width: 1200, height: 630, alt: name }],
  },
  twitter: {
    card: 'summary_large_image',
    ...(seo?.twitterHandle ? { site: seo.twitterHandle, creator: seo.twitterHandle } : {}),
  },
  ...(seo?.googleSiteVerification ? { verification: { google: seo.googleSiteVerification } } : {}),
});
