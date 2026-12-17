import { PAGE_BODY_BLOCK_SLUGS } from '@adstia/blocks';
import type { CollectionConfig, FilterOptions, Where } from 'payload';

import { anyone, studioOnly, superAdminOnly } from '../access/roles';
import { blocks } from '../blocks';
import { pageSettingFields } from '../fields/pageBody';
import { ADMIN_GROUPS } from './groups';

/** The block's name, as editors see it. */
const blockLabel = (slug: string) => {
  const label = blocks.find((block) => block.slug === slug)?.labels?.singular;
  return typeof label === 'string' ? label : slug;
};

/** A page of this site marked "Use as a template". */
const siteStarter: FilterOptions = ({ data }) => {
  const isTemplate: Where = { isTemplate: { equals: true } };
  const site = data?.site && typeof data.site === 'object' ? data.site.id : data?.site;
  return site ? { and: [{ site: { equals: site } }, isTemplate] } : isTemplate;
};

/**
 * Page types (dynamic-pages.md §7): what kinds of page a site has, as data. A type names its
 * pages ("Insurance guide"), says what they do (switches the site's code reads instead of
 * template names), and gives new pages their defaults. Only super-admins manage them; adding
 * one needs no code, migration or deploy.
 */
export const PageTypes: CollectionConfig = {
  slug: 'page-types',
  labels: { singular: 'Page type', plural: 'Page types' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    description: 'The kinds of page a site has. New page lists them as content types.',
    defaultColumns: ['name', 'key', 'article', 'updatedAt'],
  },
  access: {
    // The website reads a page's type with the page.
    read: anyone,
    create: superAdminOnly,
    update: superAdminOnly,
    delete: superAdminOnly,
  },
  indexes: [{ fields: ['site', 'key'], unique: true }],
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 60, admin: { width: '50%' } },
        {
          name: 'key',
          type: 'text',
          required: true,
          maxLength: 40,
          validate: (value: unknown) =>
            typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value)
              ? true
              : 'Lowercase letters, digits and dashes, starting with a letter.',
          admin: {
            width: '50%',
            description: 'A short name for code and filters, e.g. insurance. Not shown to readers.',
          },
        },
      ],
    },
    { name: 'description', type: 'textarea', maxLength: 300 },
    {
      type: 'collapsible',
      label: 'What its pages do',
      fields: [
        {
          name: 'article',
          label: 'Articles',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description:
              'Listed in article hubs, archives and related articles, with bylines and dates. AI can write them.',
          },
        },
        {
          name: 'carrierReview',
          label: 'Carrier reviews',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'Have the carrier widget fields; carrier cards pick from these pages.',
          },
        },
        {
          name: 'homepage',
          label: 'Homepage',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'The one page of this type is the site’s homepage, at /.',
          },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Defaults',
      admin: { description: 'Used when a page leaves its setting empty.' },
      fields: [
        {
          name: 'defaults',
          type: 'group',
          label: false,
          fields: [
            {
              type: 'row',
              fields: pageSettingFields(false),
            },
          ],
        },
      ],
    },
    {
      name: 'allowedBlocks',
      label: 'Sections it can use',
      type: 'select',
      hasMany: true,
      options: PAGE_BODY_BLOCK_SLUGS.map((value) => ({ label: blockLabel(value), value })),
      admin: { description: 'What "Add block" offers on its pages. Empty: every section.' },
    },
    {
      name: 'starterPage',
      label: 'Starts from',
      type: 'relationship',
      relationTo: 'pages',
      filterOptions: siteStarter,
      admin: {
        description:
          'New pages of this type start as a copy of this page (marked "Use as a template"). Empty: blank.',
      },
    },
  ],
};
