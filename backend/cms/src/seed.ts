/**
 * Local development seed: the affordableplans site with its local domains, and its settings
 * document. Safe to re-run. Usage: pnpm --filter @adstia/cms seed
 */
import config from '@payload-config';
import { getPayload } from 'payload';

import { richText } from './lib/lexical';

const SITE = {
  slug: 'affordableplans',
  name: 'Affordable Plans',
  domains: [
    'affordableplans.net',
    'www.affordableplans.net',
    'affordableplans.localhost',
    'localhost',
  ],
};

const payload = await getPayload({ config });

const existing = await payload.find({
  collection: 'sites',
  where: { slug: { equals: SITE.slug } },
  limit: 1,
  overrideAccess: true,
});

const data = {
  name: SITE.name,
  slug: SITE.slug,
  status: 'active' as const,
  domains: SITE.domains.map((domain) => ({ domain })),
};

const site = existing.docs[0]
  ? await payload.update({
      collection: 'sites',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
    })
  : await payload.create({ collection: 'sites', data, overrideAccess: true });

/** Site-wide SEO values the legacy site hard-coded (src/lib/seo.config.ts, public/). */
const SEO = {
  twitterHandle: '@affordableplans',
  googleSiteVerification: 'googleecf84382c903c91c.html',
  googleVerificationFiles: ['googleecf84382c903c91c.html'],
};

/** The legal disclaimer the legacy footer hard-coded; now site content. */
const FOOTER_DISCLAIMER = richText(
  'This website is operated by Tyler Victor Moallem and is not the Health Insurance Marketplace website. In offering this website, Tyler Victor Moallem is required to comply with all applicable federal law, including the standards established under 45 C.F.R. 155.220(c) and (d) and standards established under 45 C.F.R. 155.260 to protect the privacy and security of personally identifiable information.',
  'This website may not display all data on Affordable Plans being offered in your state through the Health Insurance Marketplace website. To see all available data on Affordable Plans options in your state, go to Health Insurance Marketplace website at HealthCare.gov. Affordableplans.net is an independent broker, Tyler Victor Moallem, and is licensed. Licenses available upon request. This website is privately owned and operated by Tyler Victor Moallem, a licensed insurance agent, NPN #16129631. License numbers are available upon request and are provided where required by law. Our residential California Insurance License #: 0H29378.',
);

const { docs: settingsDocs } = await payload.find({
  collection: 'site-settings',
  where: { site: { equals: site.id } },
  limit: 1,
  depth: 0,
  overrideAccess: true,
});
const settings = settingsDocs[0];
if (!settings) {
  await payload.create({
    collection: 'site-settings',
    data: {
      site: site.id,
      mainFooter: { footerDisclaimer: FOOTER_DISCLAIMER },
      organization: { name: SITE.name, url: 'https://affordableplans.net' },
      seo: SEO,
    },
    overrideAccess: true,
  });
} else {
  // Fill in defaults an editor has not set yet; never overwrite their content.
  await payload.update({
    collection: 'site-settings',
    id: settings.id,
    data: {
      mainFooter: {
        ...settings.mainFooter,
        footerDisclaimer: settings.mainFooter?.footerDisclaimer ?? FOOTER_DISCLAIMER,
      },
      organization: {
        ...settings.organization,
        name: settings.organization?.name || SITE.name,
        url: settings.organization?.url || 'https://affordableplans.net',
      },
      seo: {
        twitterHandle: settings.seo?.twitterHandle || SEO.twitterHandle,
        googleSiteVerification: settings.seo?.googleSiteVerification || SEO.googleSiteVerification,
        googleVerificationFiles: settings.seo?.googleVerificationFiles?.length
          ? settings.seo.googleVerificationFiles
          : SEO.googleVerificationFiles,
      },
    },
    overrideAccess: true,
  });
}

payload.logger.info(`Seeded site "${site.name}" (id ${site.id}): ${SITE.domains.join(', ')}`);
process.exit(0);
