import { validateHeadCode } from '@adstia/sdk/head-code';
import { validateJsonLd } from '@adstia/sdk/json-ld';
import type { Field, Tab, TextField } from 'payload';

import { siteAdminField } from '../access/roles';

import { validateSlug } from '../lib/paths';
import { showWhen } from '../lib/showWhen';

/** Internal document name. Also the default slug and the fallback meta title. */
export const nameField: TextField = {
  name: 'name',
  type: 'text',
  required: true,
  admin: {
    description: 'Used in the CMS, as the default URL slug and as the fallback meta title.',
  },
  hooks: { beforeDuplicate: [({ value }) => (value ? `${value} (copy)` : value)] },
};

export const slugField: TextField = {
  name: 'slug',
  type: 'text',
  index: true,
  validate: (value: unknown) => validateSlug(value),
  admin: { description: 'Last part of the URL. Filled in from the name when left empty.' },
  hooks: { beforeDuplicate: [({ value }) => (value ? `${value}-copy` : value)] },
};

/** Computed by the path hook; the site looks documents up by it. */
export const pathField: TextField = {
  name: 'path',
  label: 'URL path',
  type: 'text',
  index: true,
  admin: {
    readOnly: true,
    description: 'Generated from the folder and slug.',
  },
  hooks: { beforeDuplicate: [() => null] },
};

/** Publish timestamps, maintained by `setPublishDates`. */
export const publishingFields: Field[] = [
  {
    type: 'collapsible',
    label: 'Publishing',
    admin: { position: 'sidebar', initCollapsed: true },
    fields: [
      {
        name: 'firstPublishedAt',
        type: 'date',
        admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        // A copy is a new, unpublished page.
        hooks: { beforeDuplicate: [() => null] },
      },
      {
        name: 'publishedAt',
        label: 'Last published at',
        type: 'date',
        admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        hooks: { beforeDuplicate: [() => null] },
      },
    ],
  },
];

/** How the document was created. Set by code (AI jobs, templates, migration), never by editors. */
export const sourceField: Field = {
  name: 'source',
  type: 'select',
  defaultValue: 'manual',
  options: [
    { label: 'Manual', value: 'manual' },
    { label: 'AI', value: 'ai' },
    { label: 'Template', value: 'template' },
    { label: 'Migration', value: 'migration' },
  ],
  admin: { position: 'sidebar', readOnly: true },
  hooks: { beforeDuplicate: [() => 'manual'] },
};

/**
 * ID in affordableplans-payload, e.g. "carrier-pages:42". Set by the migration so it can be
 * re-run (upsert by this key) and can resolve references. Hidden unless set.
 */
export const legacyIdField: Field = {
  name: 'legacyId',
  label: 'Legacy ID',
  type: 'text',
  index: true,
  admin: {
    position: 'sidebar',
    readOnly: true,
    condition: showWhen({ field: 'legacyId', truthy: true }),
  },
  hooks: { beforeDuplicate: [() => null] },
};

const SEO_TITLE = 'Shown in search results and browser tabs. Aim for 50–60 characters.';
const SEO_DESCRIPTION = 'Shown under the title in search results. Aim for 120–160 characters.';

export const seoTab: Tab = {
  label: 'SEO',
  description: 'How the page appears in search engines and when shared.',
  fields: [
    {
      name: 'metaTitle',
      type: 'text',
      admin: { description: `${SEO_TITLE} Falls back to the name.` },
    },
    { name: 'metaDescription', type: 'textarea', admin: { description: SEO_DESCRIPTION } },
    {
      name: 'seoImage',
      label: 'Social share image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Used when the page is shared. 1200 × 630 px works best.' },
    },
    { name: 'preventIndex', type: 'checkbox', label: 'Hide from search engines (noindex)' },
  ],
};

/**
 * A page's SEO tab: the shared fields, then structured data and code of its own. The site's
 * automatic JSON-LD (Organization, the page's type, breadcrumbs) needs nothing here; these are for
 * what it does not cover on this one page.
 */
export const pageSeoTab: Tab = {
  ...seoTab,
  fields: [
    ...seoTab.fields,
    {
      type: 'collapsible',
      label: 'Structured data & code (advanced)',
      admin: {
        initCollapsed: true,
        description:
          'The site already describes every page to search engines (its organization, the page type’s structured data, breadcrumbs). Add here only what this page needs on top.',
      },
      fields: [
        {
          name: 'extraSchema',
          label: 'Extra structured data (JSON-LD)',
          type: 'textarea',
          validate: validateJsonLd,
          custom: { studio: { appearance: 'code' } },
          admin: {
            placeholder: '{\n  "@type": "HowTo",\n  "name": "How to file a claim"\n}',
            description:
              'schema.org JSON-LD for this page only, e.g. a HowTo or a VideoObject: a JSON object or a list of them, with or without its <script type="application/ld+json"> tag. Added next to the automatic structured data; to replace that, set Structured data to None in Layout & SEO. Check it with Google’s Rich Results Test.',
          },
        },
        {
          name: 'headCode',
          label: 'Page head code',
          type: 'textarea',
          validate: validateHeadCode,
          // It runs on the live site: only site admins may set it (Payload ignores others).
          access: { create: siteAdminField, update: siteAdminField },
          custom: { studio: { appearance: 'code', adminOnly: true } },
          admin: {
            placeholder: '<script async src="https://widget.example.com/loader.js"></script>',
            description:
              'HTML added to the <head> of this page only, after the site’s own head code, e.g. a conversion pixel. Only <script>, <meta>, <link>, <style> and <noscript>. It runs on the live page, so add only code you trust. Not run in the studio preview.',
          },
        },
      ],
    },
  ],
};

/** Listing tags, used by the knowledge, archive and author listings. */
export const storyTagsField: TextField = {
  name: 'storyTags',
  label: 'Listing tags',
  type: 'text',
  hasMany: true,
  admin: {
    position: 'sidebar',
    description: 'Puts the page in tag listings and archives, e.g. "reviews".',
  },
};
