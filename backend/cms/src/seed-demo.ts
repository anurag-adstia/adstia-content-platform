/**
 * Demo content for local development and end-to-end checks, on the seeded affordableplans
 * site: a homepage, a folder with an insurance article and its author, a legal page and the
 * navigation. Run `pnpm seed` first. Safe to re-run (documents are matched by legacyId).
 * Usage: pnpm --filter @adstia/cms seed:demo
 */
import config from '@payload-config';
import type { CollectionSlug } from 'payload';
import { getPayload } from 'payload';

import { heading, richText } from './lib/lexical';

const payload = await getPayload({ config });

const { docs: sites } = await payload.find({
  collection: 'sites',
  where: { slug: { equals: 'affordableplans' } },
  limit: 1,
  overrideAccess: true,
});
const site = sites[0];
if (!site) throw new Error('Run `pnpm seed` first: the affordableplans site is missing.');

/** Creates or updates the document with this legacyId on the site. */
const upsert = async (
  collection: Extract<CollectionSlug, 'pages' | 'authors' | 'folders'>,
  legacyId: string,
  data: Record<string, unknown>,
): Promise<{ id: number; path?: string | null }> => {
  const { docs } = await payload.find({
    collection,
    where: { and: [{ site: { equals: site.id } }, { legacyId: { equals: legacyId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const full = { ...data, site: site.id, legacyId };
  const existing = docs[0];
  // The data is a plain object assembled above; Payload validates it against the collection.
  const doc = existing
    ? await payload.update({
        collection,
        id: existing.id,
        data: full as never,
        overrideAccess: true,
      })
    : await payload.create({ collection, data: full as never, overrideAccess: true });
  return doc as { id: number; path?: string | null };
};

const published = { _status: 'published' };

const author = await upsert('authors', 'demo:author', {
  ...published,
  name: 'Jane Doe',
  jobTitle: 'Senior insurance writer',
  shortBio: richText('Jane has covered car and home insurance for ten years.'),
});

const folder = await upsert('folders', 'demo:folder', { name: 'Car insurance' });

const article = await upsert('pages', 'demo:article', {
  ...published,
  name: 'Gap insurance explained',
  template: 'insurance',
  folder: folder.id,
  productType: 'car',
  storyTags: ['car-insurance'],
  author: [author.id],
  metaDescription: 'What gap insurance covers, what it costs and when you need it.',
  heroSection: {
    heroType: 'hero-1',
    heroStyle: 'dark',
    ctaType: 'none',
    heading: 'Gap insurance explained',
    subheading: 'Updated for {{year}}: what it covers and when you need it.',
    heroAuthor: true,
    heroPublish: true,
  },
  contentSections: [
    {
      bgColor: 'light',
      contentSection: [
        {
          blockType: 'contentSection',
          anchor: 'what-is-gap-insurance',
          includeTableContent: true,
          content: richText(
            heading('h2', 'What is gap insurance?'),
            'Gap insurance pays the difference between what you owe on a car and what it is worth.',
          ),
        },
      ],
    },
  ],
});

await upsert('pages', 'demo:home', {
  ...published,
  name: 'Home',
  template: 'home',
  metaTitle: 'Compare affordable insurance plans',
  sections: [
    {
      blockType: 'homeHeroSection',
      heading: 'Affordable insurance, explained',
      subheading: 'Compare plans from top carriers in minutes.',
    },
    { blockType: 'logoCarousel', vertical: 'auto' },
  ],
});

const legal = await upsert('pages', 'demo:privacy', {
  ...published,
  name: 'Privacy policy',
  template: 'legal',
  title: 'Privacy policy',
  subtitle: 'How we collect and use your information.',
  content: richText(
    heading('h2', 'Information we collect'),
    'We collect what you enter in our forms.',
  ),
});

const pageLink = (id: number) => ({
  type: 'reference',
  reference: { relationTo: 'pages', value: id },
});

const { docs: settings } = await payload.find({
  collection: 'site-settings',
  where: { site: { equals: site.id } },
  limit: 1,
  depth: 0,
  overrideAccess: true,
});
if (settings[0]) {
  await payload.update({
    collection: 'site-settings',
    id: settings[0].id,
    data: {
      mainMenu: [
        {
          label: 'Car insurance',
          link: pageLink(article.id),
          megaMenu: [
            {
              Columns: [
                {
                  heading: 'Guides',
                  links: [{ label: 'Gap insurance', link: pageLink(article.id) }],
                },
              ],
            },
          ],
        },
      ],
      mainFooter: {
        ...settings[0].mainFooter,
        footerItemBlocks: [
          {
            heading: 'Car insurance',
            links: [{ label: 'Gap insurance', link: pageLink(article.id) }],
          },
        ],
        footerLegalMenu: [{ label: 'Privacy policy', link: pageLink(legal.id) }],
      },
    } as never,
    overrideAccess: true,
  });
}

payload.logger.info(`Demo content ready: / , ${article.path}, ${legal.path}, /authors/jane-doe`);
process.exit(0);
