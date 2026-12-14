/**
 * Field groups reused by several blocks / collections. Field names match the Storyblok
 * component schemas so content can be migrated one-to-one.
 */
import type { ArrayField, Field, GroupField } from 'payload';

import { fittedEnumName } from '../blocks/dbName';
import { linkField } from './link';
import {
  breadcrumbPositionOptions,
  ctaTypeOptions,
  heroStyleOptions,
  heroTypeOptions,
  verticalOptions,
} from './options';
import { richText } from './richText';

/** Storyblok `listItem` component lists (pros, cons, tags, sameAs...). */
export const listItemsField = (name: string, label?: string): ArrayField => ({
  name,
  label,
  type: 'array',
  labels: { singular: 'Item', plural: 'Items' },
  fields: [{ name: 'item', type: 'textarea', required: true }],
});

/** Storyblok `zipcodeForm` component. */
export const zipcodeFormField = (name = 'form'): ArrayField => ({
  name,
  type: 'array',
  maxRows: 1,
  labels: { singular: 'ZIP code form', plural: 'ZIP code form' },
  fields: [
    { name: 'label', type: 'text' },
    { name: 'buttonText', type: 'text' },
    {
      name: 'passQueryString',
      type: 'checkbox',
      admin: { description: "Forward the page's query string to the quiz." },
    },
  ],
});

/**
 * Storyblok "smart-carrier-select" plugin field. `carrier` is the carrier's path, e.g.
 * /car-insurance/companies/geico, used as the key into the carrier ratings database.
 */
export const carrierConfigField = (name = 'carrier_config', label = 'Carrier'): GroupField => ({
  name,
  label,
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'carrier',
          type: 'text',
          admin: { width: '70%', description: 'Carrier path, e.g. /car-insurance/companies/geico' },
        },
        {
          name: 'vertical',
          type: 'select',
          options: verticalOptions,
          // Short per-table enum name; the default exceeds Postgres' 63-char identifier limit.
          enumName: fittedEnumName('vertical'),
          admin: { width: '30%' },
        },
      ],
    },
  ],
});

/** Storyblok `breadcrumbs` component (with `breadcrumb_item` children). */
export const breadcrumbsField: GroupField = {
  name: 'breadcrumbs',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'disabled', type: 'checkbox', admin: { width: '50%' } },
        {
          name: 'position',
          type: 'select',
          options: breadcrumbPositionOptions,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Breadcrumb', plural: 'Breadcrumbs' },
      fields: [{ name: 'label', type: 'text', required: true }, linkField({ name: 'link' })],
    },
  ],
};

/** Storyblok `heroSection` component (with `heroHighlight` children). */
export const heroSectionField: GroupField = {
  name: 'heroSection',
  label: 'Hero',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'heroType', type: 'select', options: heroTypeOptions, admin: { width: '33%' } },
        { name: 'heroStyle', type: 'select', options: heroStyleOptions, admin: { width: '33%' } },
        { name: 'ctaType', type: 'select', options: ctaTypeOptions, admin: { width: '33%' } },
      ],
    },
    { name: 'heading', type: 'text' },
    { name: 'subheading', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    zipcodeFormField('form'),
    {
      name: 'button',
      type: 'blocks',
      blocks: [],
      blockReferences: ['button'],
    },
    {
      name: 'heroHighlights',
      type: 'array',
      labels: { singular: 'Highlight', plural: 'Highlights' },
      fields: [
        { name: 'icon', type: 'upload', relationTo: 'media' },
        { name: 'text', type: 'text' },
      ],
    },
    richText({ name: 'disclaimer' }),
    {
      type: 'row',
      fields: [
        { name: 'heroAuthor', label: 'Show author', type: 'checkbox' },
        { name: 'heroBreadcrumb', label: 'Show breadcrumbs', type: 'checkbox' },
        { name: 'heroDisclaimer', label: 'Show disclaimer', type: 'checkbox' },
        { name: 'heroPublish', label: 'Show publish date', type: 'checkbox' },
      ],
    },
  ],
};

/** Shorthand for an upload-to-media field. */
export const mediaField = (name: string, extra: Partial<Field> = {}): Field =>
  ({ name, type: 'upload', relationTo: 'media', ...extra }) as Field;

/** Help text for plain-text fields the website renders with links (table cells, footnotes). */
export const INLINE_LINK_HINT =
  'Links: [text](https://…) or [text](/page-path). Bare https:// addresses link too.';
