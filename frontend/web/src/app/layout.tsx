import '@/styles/globals.css';

import { PREVIEW_PARAM } from '@adstia/sdk';
import type { Metadata } from 'next';
import { Inter, Roboto } from 'next/font/google';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import {
  getPageByPath,
  getRequestHost,
  getSite,
  getSiteOrigin,
  getSiteSettings,
  hostnameOf,
  isLocalHost,
} from '@/cms';
import ClarityTracker from '@/components/ClarityTracker';
import InitScript from '@/components/InitScript';
import Footer from '@/components/layout/Footer';
import { HeadCode } from '@/components/HeadCode';
import Header from '@/components/layout/Header';
import { TrackingBody, TrackingHead } from '@/components/Tracking';
import JsonLd from '@/components/ui/JsonLd';
import SchemaJson from '@/components/ui/SchemaJson';
import { buildNavigation } from '@/lib/content/navigation';
import { carrierPageProduct } from '@/lib/carriers/pageProduct';
import { buildPageSchemas } from '@/lib/content/pageSchemas';
import { siteMetadata } from '@/lib/seo.config';
import { getPreview, STUDIO_PREVIEW_HEADER } from '@/lib/studio/preview';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading',
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  if (!site) return {};
  const [origin, settings] = await Promise.all([getSiteOrigin(), getSiteSettings()]);
  return siteMetadata({ name: site.name, origin, seo: settings?.seo });
}

/** Every page: the site's header, footer, structured data and tracking. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  if (!site) {
    return (
      <html lang="en-US">
        <body>{children}</body>
      </html>
    );
  }

  const requestHeaders = await headers();
  const pathname = requestHeaders.get('x-pathname') ?? '/';
  // A studio preview shows a draft to an editor: no analytics, and no published-page schema.
  const preview = await getPreview({
    [PREVIEW_PARAM]: requestHeaders.get(STUDIO_PREVIEW_HEADER) ?? undefined,
  });
  const [settings, match, origin, host] = await Promise.all([
    getSiteSettings(),
    preview ? null : getPageByPath(pathname),
    getSiteOrigin(),
    getRequestHost(),
  ]);
  const navigation = buildNavigation(settings, site.name);
  const schemaSite = { name: site.name, origin };
  // A carrier review page's Product (its rating and reviews) comes from the carrier API.
  const product = match?.collection === 'pages' ? await carrierPageProduct(match.doc) : null;
  const pageSchemas = match
    ? [...buildPageSchemas(match, schemaSite), ...(product ? [product] : [])]
    : [];
  const tracking = settings?.tracking;
  const trackingEnabled = !preview && !isLocalHost(hostnameOf(host));

  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        <SchemaJson organization={settings?.organization} origin={origin} />
        {pageSchemas.map((schema, index) => (
          <JsonLd key={`page-schema-${index}`} data={schema} />
        ))}
        <TrackingHead tracking={tracking} enabled={trackingEnabled} />
        <HeadCode
          metaTags={settings?.head?.metaTags}
          customCode={settings?.head?.customCode}
          includeCode={!preview}
        />
        {/* The page's own head code (pages → SEO), after the site's. None in a preview. */}
        {match?.collection === 'pages' && (
          <HeadCode customCode={match.doc.headCode} includeCode={!preview} />
        )}
      </head>
      <body id="root" className={`${inter.variable} ${roboto.variable}`}>
        <TrackingBody tracking={tracking} enabled={trackingEnabled} />
        <Header data={navigation} />
        {children}
        <Footer data={navigation} />
        <InitScript />
        <ClarityTracker />
      </body>
    </html>
  );
}
