import type { CollectionConfig, FieldHook } from 'payload';
import { ValidationError } from 'payload';

import { siteRecordUpdate, superAdminField, superAdminOnly } from '../access/roles';
import { ADMIN_GROUPS } from './groups';
import { liveEvents, siteOfSelf } from '../hooks/outbox';
import { createStarterPageTypes } from '../hooks/pageType';
import { dropSiteList } from '../lib/siteList';

/** Domains, name or status changed: refresh host lookups and everything of the site. */
const siteEvents = liveEvents('site.changed', siteOfSelf);

/** "https://WWW.Example.com/" → "www.example.com" */
export const normalizeDomain = (value: unknown): string =>
  typeof value === 'string'
    ? value
        .trim()
        .toLowerCase()
        .replace(/^[a-z]+:\/\//, '')
        .replace(/\/.*$/, '')
    : '';

const normalizeDomainHook: FieldHook = ({ value }) => normalizeDomain(value);

/**
 * One row per website. The multi-tenant plugin uses this as the tenant collection: every
 * content document has a `site` field pointing here.
 */
export const Sites: CollectionConfig = {
  slug: 'sites',
  labels: { singular: 'Site', plural: 'Sites' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.admin,
    description: 'Websites served by this CMS. The web app picks the site from the request domain.',
    defaultColumns: ['name', 'slug', 'status', 'updatedAt'],
  },
  access: {
    // The public web app resolves domain → site, so active sites are public.
    read: ({ req: { user } }) => (user ? true : { status: { equals: 'active' } }),
    create: superAdminOnly,
    update: siteRecordUpdate,
    delete: superAdminOnly,
  },
  hooks: {
    afterChange: [siteEvents.afterChange, createStarterPageTypes, dropSiteList],
    afterDelete: [siteEvents.afterDelete, dropSiteList],
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        const domains: string[] = (data?.domains ?? [])
          .map((row: { domain?: string }) => normalizeDomain(row?.domain))
          .filter(Boolean);
        const duplicate = domains.find((domain, index) => domains.indexOf(domain) !== index);
        if (duplicate) {
          throw new ValidationError({
            collection: 'sites',
            errors: [{ path: 'domains', message: `${duplicate} is listed twice.` }],
          });
        }
        if (!domains.length) return data;
        const { docs } = await req.payload.find({
          collection: 'sites',
          where: {
            and: [
              { 'domains.domain': { in: domains } },
              ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
            ],
          },
          depth: 0,
          limit: 1,
          overrideAccess: true,
          req,
        });
        if (docs[0]) {
          throw new ValidationError({
            collection: 'sites',
            errors: [
              {
                path: 'domains',
                message: `A domain is already used by the site "${docs[0].name}".`,
              },
            ],
          });
        }
        return data;
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      access: { update: superAdminField },
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Lowercase letters, numbers and dashes, e.g. affordableplans.',
      admin: { description: 'Stable id used in code and cache tags. Cannot change later.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
      access: { update: superAdminField },
      admin: { position: 'sidebar', description: 'Inactive sites are hidden from the public API.' },
    },
    {
      name: 'domains',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Domain', plural: 'Domains' },
      access: { update: superAdminField },
      admin: {
        description: 'Hostnames that serve this site, without https://. The first is the primary.',
      },
      fields: [
        {
          name: 'domain',
          type: 'text',
          required: true,
          hooks: { beforeValidate: [normalizeDomainHook] },
        },
      ],
    },
  ],
};
