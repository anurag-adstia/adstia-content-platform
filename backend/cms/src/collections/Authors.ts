import type { CollectionConfig } from 'payload';

import { contentAccess, studioOnly, publishedOrMember } from '../access/roles';
import { linkField } from '../fields/link';
import { relatedCardLayoutOptions } from '../fields/options';
import {
  legacyIdField,
  nameField,
  pathField,
  publishingFields,
  seoTab,
  slugField,
  sourceField,
} from '../fields/page';
import { richText } from '../fields/richText';
import { redirectOnMove, requirePathOnPublish, resolvePath, setPublishDates } from '../hooks/paths';
import { ADMIN_GROUPS } from './groups';
import { activityHooks } from '../hooks/activity';
import { pageChangeEvents, pageDeleteEvent, snapshotLiveRow } from '../hooks/outbox';

const activity = activityHooks('authors');

/** Empty, or a full http(s) web address (it goes into the site's structured data). */
export const validateWebAddress = (value: unknown): true | string => {
  if (typeof value !== 'string' || !value.trim()) return true;
  try {
    const { protocol } = new URL(value.trim());
    if (protocol === 'http:' || protocol === 'https:') return true;
  } catch {
    // not a URL
  }
  return 'Enter a full web address, starting with https://';
};

/** Writers, editors and reviewers. Each has a public profile at /authors/<slug>. */
export const Authors: CollectionConfig = {
  slug: 'authors',
  labels: { singular: 'Author', plural: 'Authors' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    description: 'Writers, editors and reviewers. Each one has a public profile page.',
    defaultColumns: ['name', 'jobTitle', 'path', '_status', 'updatedAt'],
    listSearchableFields: ['name', 'path'],
    pagination: { defaultLimit: 50 },
  },
  access: {
    read: publishedOrMember,
    readVersions: ({ req: { user } }) => Boolean(user),
    ...contentAccess,
  },
  versions: { drafts: { autosave: { interval: 800 }, schedulePublish: true }, maxPerDoc: 50 },
  indexes: [{ fields: ['site', 'path'], unique: true }],
  hooks: {
    beforeValidate: [resolvePath('authors')],
    beforeChange: [snapshotLiveRow('authors'), requirePathOnPublish('authors'), setPublishDates],
    afterChange: [redirectOnMove, pageChangeEvents('authors'), activity.afterChange],
    beforeDelete: [pageDeleteEvent('authors')],
    afterDelete: [activity.afterDelete],
  },
  fields: [
    {
      ...nameField,
      admin: { description: 'Full name, as shown on the site. Also the default URL slug.' },
    },
    {
      type: 'collapsible',
      label: 'URL',
      admin: { position: 'sidebar' },
      fields: [
        slugField,
        { ...pathField, admin: { ...pathField.admin, description: '/authors/ and the slug.' } },
      ],
    },
    sourceField,
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Profile',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'jobTitle', type: 'text', admin: { width: '50%' } },
                {
                  name: 'profileImage',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              // An outside expert's own employer; empty means this site's organization.
              type: 'row',
              fields: [
                {
                  name: 'worksForName',
                  label: 'Works for',
                  type: 'text',
                  admin: {
                    width: '50%',
                    description:
                      'Only for someone who does not work for this site, e.g. an outside expert. Empty: the site’s organization.',
                  },
                },
                {
                  name: 'worksForUrl',
                  label: 'Works for website',
                  type: 'text',
                  validate: validateWebAddress,
                  admin: { width: '50%', placeholder: 'https://www.iii.org' },
                },
              ],
            },
            richText({
              name: 'shortBio',
              admin: { description: 'One or two sentences, shown in author boxes on articles.' },
            }),
            richText({
              name: 'fullBio',
              admin: { description: "Shown on the author's profile page." },
            }),
            richText({ name: 'credentials' }),
            richText({ name: 'expertise', blocks: 'full' }),
          ],
        },
        {
          label: 'Links & settings',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  ...linkField({ name: 'linkedInURL', label: 'LinkedIn URL' }),
                  admin: { width: '50%' },
                },
                {
                  ...linkField({ name: 'twitterURL', label: 'Twitter / X URL' }),
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'relatedArticleLayout',
              label: 'Article list layout',
              type: 'select',
              options: relatedCardLayoutOptions,
              defaultValue: 'list',
              admin: { description: "How the author's articles are listed on the profile page." },
            },
          ],
        },
        seoTab,
      ],
    },
    ...publishingFields,
    legacyIdField,
  ],
};
