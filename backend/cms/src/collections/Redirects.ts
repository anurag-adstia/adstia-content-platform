import type { CollectionConfig, FieldHook } from 'payload';

import { anyone, siteAdminAccess } from '../access/roles';
import { normalizeRedirectFrom } from '../lib/paths';
import { ADMIN_GROUPS } from './groups';
import { liveEvents, siteOfField } from '../hooks/outbox';

/** Any redirect change refreshes the site's redirect list in the web app. */
const redirectEvents = liveEvents('redirects.changed', siteOfField);

const normalizeFrom: FieldHook = ({ value }) => normalizeRedirectFrom(value) ?? value;

/**
 * URL redirects per site. Created automatically when a published page or folder moves;
 * site-admins can also add them by hand. The web app applies them.
 */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirect', plural: 'Redirects' },
  admin: {
    useAsTitle: 'from',
    group: ADMIN_GROUPS.site,
    description: 'Old URLs that send visitors to a new one. Pages that move get one automatically.',
    defaultColumns: ['from', 'to', 'type', 'source', 'updatedAt'],
    listSearchableFields: ['from', 'to'],
    pagination: { defaultLimit: 100 },
  },
  hooks: {
    afterChange: [redirectEvents.afterChange],
    afterDelete: [redirectEvents.afterDelete],
  },
  access: {
    read: anyone,
    ...siteAdminAccess,
  },
  indexes: [{ fields: ['site', 'from'], unique: true }],
  fields: [
    {
      name: 'from',
      type: 'text',
      required: true,
      index: true,
      hooks: { beforeValidate: [normalizeFrom] },
      validate: (value: unknown) =>
        normalizeRedirectFrom(value) ? true : 'A path on this site, e.g. /old-page.',
      admin: { description: 'Path on this site, e.g. /old-page.' },
    },
    {
      name: 'to',
      type: 'text',
      required: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && (/^\//.test(value) || /^https?:\/\//.test(value))
          ? true
          : 'A path on this site (/new-page) or a full URL (https://…).',
      admin: { description: 'Path on this site (/new-page) or a full URL.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: '301',
          options: [
            { label: '301 permanent', value: '301' },
            { label: '302 temporary', value: '302' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'source',
          type: 'select',
          defaultValue: 'manual',
          options: [
            { label: 'Manual', value: 'manual' },
            { label: 'Automatic (page moved)', value: 'auto' },
            { label: 'Migration', value: 'migration' },
          ],
          admin: { width: '50%', readOnly: true },
        },
      ],
    },
  ],
};
