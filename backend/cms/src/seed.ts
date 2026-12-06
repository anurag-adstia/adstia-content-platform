/**
 * Local development seed: the affordableplans site with its local domains, and its settings
 * document. Safe to re-run. Usage: pnpm --filter @adstia/cms seed
 */
import config from '@payload-config';
import { getPayload } from 'payload';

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

const settings = await payload.count({
  collection: 'site-settings',
  where: { site: { equals: site.id } },
  overrideAccess: true,
});
if (!settings.totalDocs) {
  await payload.create({
    collection: 'site-settings',
    data: { site: site.id },
    overrideAccess: true,
  });
}

payload.logger.info(`Seeded site "${site.name}" (id ${site.id}): ${SITE.domains.join(', ')}`);
process.exit(0);
