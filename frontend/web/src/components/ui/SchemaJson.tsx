import type { SiteSetting } from '@adstia/types';

import { asMedia } from '@/lib/content/media';

import JsonLd from './JsonLd';

/** The site's Organization structured data, from its site settings. */
export default function SchemaJson({
  organization,
  origin,
}: {
  organization: SiteSetting['organization'] | null | undefined;
  origin: string;
}) {
  if (!organization?.name) return null;

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: organization.name,
    legalName: organization.legalName ?? undefined,
    url: organization.url || origin,
    logo: asMedia(organization.logo)?.url ?? undefined,
    description: organization.description ?? undefined,
    foundingDate: organization.foundingDate ?? undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: organization.streetAddress ?? undefined,
      addressLocality: organization.addressLocality ?? undefined,
      addressRegion: organization.addressRegion ?? undefined,
      postalCode: organization.postalCode ?? undefined,
      addressCountry: organization.addressCountry ?? undefined,
    },
    contactPoint: organization.contactPointBlock?.map((point) => ({
      '@type': 'ContactPoint',
      telephone: point.telephone ?? undefined,
      contactType: point.contactType ?? undefined,
      contactOption: point.contactOption ?? undefined,
      areaServed: point.areaServed ?? undefined,
      availableLanguage: point.availableLanguage ?? undefined,
      description: point.description ?? undefined,
    })),
    // Each row may hold one URL or several, one per line (as migrated from Storyblok).
    sameAs: organization.sameAsBlock
      ?.flatMap((row) => row.item.split('\n'))
      .map((url) => url.trim())
      .filter(Boolean),
    founder: organization.founderBlock?.map((founder) => ({
      '@type': 'Person',
      name: founder.name ?? undefined,
      jobTitle: founder.jobTitle ?? undefined,
    })),
  };

  return <JsonLd data={data} />;
}
