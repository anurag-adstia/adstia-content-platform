import '@/styles/globals.css';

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
import Header from '@/components/layout/Header';
import { TrackingBody, TrackingHead } from '@/components/Tracking';
import JsonLd from '@/components/ui/JsonLd';
import SchemaJson from '@/components/ui/SchemaJson';
import { buildNavigation } from '@/lib/content/navigation';
import { buildPageSchemas } from '@/lib/content/pageSchemas';
import { siteMetadata } from '@/lib/seo.config';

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
      <html lang="en">
        <body>{children}</body>
      </html>
    );
  }

  const pathname = (await headers()).get('x-pathname') ?? '/';
  const [settings, match, origin, host] = await Promise.all([
    getSiteSettings(),
    getPageByPath(pathname),
    getSiteOrigin(),
    getRequestHost(),
  ]);
  const navigation = buildNavigation(settings, site.name);
  const schemaSite = { name: site.name, origin };
  const pageSchemas = match ? buildPageSchemas(match, schemaSite) : [];
  const tracking = settings?.tracking;
  const trackingEnabled = !isLocalHost(hostnameOf(host));

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <SchemaJson organization={settings?.organization} origin={origin} />
        {pageSchemas.map((schema, index) => (
          <JsonLd key={`page-schema-${index}`} data={schema} />
        ))}
        <TrackingHead tracking={tracking} enabled={trackingEnabled} />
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
