import { CONTENT_SECTION_BLOCK_SLUGS, HOME_SECTION_BLOCK_SLUGS } from '@adstia/blocks';
import type { CollectionConfig, Condition, Field, RelationshipField } from 'payload';

import { contentAccess, studioOnly, publishedOrMember } from '../access/roles';
import {
  aboutSectionLayoutOptions,
  colTypeOptions,
  headlineSizeOptions,
  listArticleLayoutOptions,
  pageLayoutOptions,
  productTypeOptions,
  relatedCardLayoutOptions,
  relatedModeOptions,
  sectionBgColorOptions,
  sectionPaddingOptions,
  textAlignOptions,
} from '../fields/options';
import {
  legacyIdField,
  nameField,
  pathField,
  publishingFields,
  seoTab,
  slugField,
  sourceField,
  storyTagsField,
} from '../fields/page';
import { richText } from '../fields/richText';
import { breadcrumbsField, heroSectionField, listItemsField } from '../fields/shared';
import { redirectOnMove, requirePathOnPublish, resolvePath, setPublishDates } from '../hooks/paths';
import { showWhen } from '../lib/showWhen';
import { sameSite } from './AiGuides';
import { ADMIN_GROUPS } from './groups';
import { activityHooks } from '../hooks/activity';
import { setContentSize } from '../hooks/contentSize';
import { pageChangeEvents, pageDeleteEvent, snapshotLiveRow } from '../hooks/outbox';
import { studioFilter } from '../lib/studioFilter';

/**
 * One collection for every page on a site. `template` picks the layout and which fields show.
 * Replaces the legacy Pages (home/about/blog/archive), InsurancePages, CarrierPages and LegalPages.
 */
export const PAGE_TEMPLATES = [
  { label: 'Home', value: 'home' },
  { label: 'About', value: 'about' },
  { label: 'Knowledge (blog index)', value: 'blog' },
  { label: 'Archive (tag archive)', value: 'archive' },
  { label: 'Insurance guide', value: 'insurance' },
  { label: 'Carrier review', value: 'carrier' },
  { label: 'Legal', value: 'legal' },
] as const;

type Template = (typeof PAGE_TEMPLATES)[number]['value'];

const isTemplate = (...templates: Template[]): Condition =>
  showWhen({ field: 'template', in: templates });

const ARTICLE: Template[] = ['insurance', 'carrier'];
const isArticle = isTemplate(...ARTICLE);

/** Legacy `contentSectionWrapper`: groups of blocks sharing one background. */
const contentSectionsField: Field = {
  name: 'contentSections',
  label: 'Content sections',
  type: 'array',
  labels: { singular: 'Section group', plural: 'Section groups' },
  admin: {
    condition: isArticle,
    description: 'The body of the page. Each group shares one background; add blocks inside it.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'bgColor',
          label: 'Background',
          type: 'select',
          options: sectionBgColorOptions,
          admin: { width: '50%' },
        },
        {
          name: 'padding',
          type: 'select',
          options: sectionPaddingOptions,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'contentSection',
      label: 'Blocks',
      type: 'blocks',
      blocks: [],
      blockReferences: [...CONTENT_SECTION_BLOCK_SLUGS],
    },
  ],
};

const aboutSectionsField: Field = {
  name: 'aboutSections',
  label: 'Sections',
  type: 'array',
  dbName: 'about_secs', // keep Postgres identifiers under 63 chars
  labels: { singular: 'Section group', plural: 'Section groups' },
  admin: { condition: isTemplate('about') },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'type', type: 'select', options: colTypeOptions, admin: { width: '33%' } },
        {
          name: 'layout',
          type: 'select',
          options: aboutSectionLayoutOptions,
          admin: { width: '33%' },
        },
        {
          name: 'bgColor',
          type: 'select',
          options: sectionBgColorOptions,
          admin: { width: '33%' },
        },
      ],
    },
    {
      name: 'sectionWrapper',
      label: 'Sections',
      type: 'array',
      dbName: 'about_secs_items',
      labels: { singular: 'Section', plural: 'Sections' },
      fields: [
        { name: 'headline', type: 'text' },
        {
          type: 'row',
          fields: [
            {
              name: 'headlineSize',
              type: 'select',
              options: headlineSizeOptions,
              admin: { width: '50%' },
            },
            {
              name: 'textAlign',
              type: 'select',
              options: textAlignOptions,
              admin: { width: '50%' },
            },
          ],
        },
        richText({ name: 'subheadline' }),
        richText({ name: 'paragraph', blocks: 'full' }),
        { name: 'image', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
};

const authorField = (name: string, label: string, description: string): RelationshipField => ({
  name,
  label,
  type: 'relationship',
  relationTo: 'authors',
  hasMany: true,
  admin: { description, width: '50%' },
});

const legalRequired = (value: unknown, { data }: { data: Partial<{ template: string }> }) =>
  data?.template === 'legal' && !(typeof value === 'string' && value.trim())
    ? 'Legal pages need a title.'
    : true;

const activity = activityHooks('pages');

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  // A page another document references (a link, a carrier card, a related article) brings only
  // what the site reads from it. Fully populated, one article came to 20-30 MB (every linked
  // page with all its blocks), too big for the web app's data cache.
  defaultPopulate: {
    name: true,
    title: true,
    slug: true,
    path: true,
    template: true,
    legacyId: true,
    metaDescription: true,
    widgetContent: true,
  },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    description: 'Every page on the site. The template decides the layout and which fields show.',
    defaultColumns: ['name', 'path', 'template', '_status', 'contentSize', 'updatedAt'],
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
    beforeValidate: [resolvePath('pages')],
    beforeChange: [
      snapshotLiveRow('pages'),
      requirePathOnPublish('pages'),
      setPublishDates,
      setContentSize,
    ],
    afterChange: [redirectOnMove, pageChangeEvents('pages'), activity.afterChange],
    beforeDelete: [pageDeleteEvent('pages')],
    afterDelete: [activity.afterDelete],
  },
  fields: [
    nameField,
    {
      name: 'template',
      type: 'select',
      required: true,
      defaultValue: 'insurance',
      options: [...PAGE_TEMPLATES],
      admin: {
        position: 'sidebar',
        description: 'Decides the page layout and which content fields are shown.',
      },
    },
    {
      name: 'isTemplate',
      label: 'Use as a template',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'New pages of the same content type can start as a copy of this one (Create new → Page → Start from).',
        condition: showWhen({ field: 'template', notIn: ['home'] }),
      },
      // A page made from a template (or a duplicate of one) is an ordinary page.
      hooks: { beforeDuplicate: [() => false] },
    },
    {
      // studio-ai-knowledge.md §3.2: the AI topic guide used when AI writes on this page.
      name: 'aiGuide',
      label: 'AI topic',
      type: 'relationship',
      relationTo: 'ai-guides',
      filterOptions: sameSite,
      admin: {
        position: 'sidebar',
        description:
          'What the AI should know when it writes on this page. Empty: the topic of the page’s folder.',
        condition: showWhen({ field: 'template', in: ['insurance', 'carrier'] }),
      },
    },
    {
      type: 'collapsible',
      label: 'URL',
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'folder',
          type: 'relationship',
          relationTo: 'folders',
          admin: {
            description: 'The folder decides the start of the URL. Empty for top level.',
            condition: showWhen({ field: 'template', notIn: ['home'] }),
          },
        },
        {
          ...slugField,
          admin: {
            ...slugField.admin,
            condition: showWhen({ field: 'template', notIn: ['home'] }),
          },
        },
        pathField,
      ],
    },
    { ...storyTagsField, admin: { ...storyTagsField.admin, condition: isArticle } },
    sourceField,
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              ...heroSectionField,
              admin: { condition: isTemplate('about', 'blog', 'archive', ...ARTICLE) },
            },
            {
              ...breadcrumbsField,
              admin: { condition: isTemplate('about', 'blog', 'archive', ...ARTICLE) },
            },
            {
              name: 'sections',
              type: 'blocks',
              blocks: [],
              blockReferences: [...HOME_SECTION_BLOCK_SLUGS],
              admin: { condition: isTemplate('home') },
            },
            aboutSectionsField,
            {
              name: 'articleListing',
              type: 'array',
              labels: { singular: 'Article list', plural: 'Article lists' },
              admin: { condition: isTemplate('blog') },
              fields: [
                { name: 'title', type: 'text' },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'tag',
                      type: 'text',
                      admin: { width: '50%', description: 'Listing tag to show, e.g. reviews' },
                    },
                    {
                      name: 'layout',
                      type: 'select',
                      options: listArticleLayoutOptions,
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'tagArchive',
              type: 'group',
              admin: { condition: isTemplate('archive') },
              fields: [
                { name: 'title', type: 'text' },
                { name: 'intro', type: 'textarea' },
                {
                  type: 'row',
                  fields: [
                    { name: 'tag', type: 'text', admin: { width: '50%' } },
                    { name: 'limit', type: 'number', admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'pageSection',
              label: 'Intro sections',
              type: 'blocks',
              blocks: [],
              blockReferences: ['pageSection'],
              admin: {
                condition: isArticle,
                description: 'Optional sections shown above the content sections.',
              },
            },
            contentSectionsField,
            // Legal template
            {
              name: 'title',
              type: 'text',
              validate: legalRequired,
              admin: { condition: isTemplate('legal') },
            },
            { name: 'subtitle', type: 'textarea', admin: { condition: isTemplate('legal') } },
            {
              type: 'row',
              admin: { condition: isTemplate('legal') },
              fields: [
                {
                  name: 'effectiveDate',
                  type: 'date',
                  admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
                },
                {
                  name: 'lastUpdated',
                  type: 'date',
                  admin: {
                    width: '50%',
                    date: { pickerAppearance: 'dayOnly' },
                    description:
                      'For search engines (structured data). The page itself shows when it was last saved.',
                  },
                },
              ],
            },
            {
              ...richText({ name: 'content', blocks: 'full' }),
              admin: { condition: isTemplate('legal') },
            },
          ],
        },
        {
          label: 'Carrier review',
          description:
            'The "How drivers feel" widget: description, editorial review, pros and cons.',
          admin: { condition: isTemplate('carrier') },
          fields: [
            {
              name: 'widgetContent',
              label: false,
              type: 'group',
              fields: [
                richText({ name: 'carrierDescription' }),
                richText({ name: 'editorialReview' }),
                { name: 'howDriverFeelContent', label: 'How drivers feel', type: 'textarea' },
                {
                  name: 'prosCons',
                  label: 'Pros & cons',
                  type: 'blocks',
                  blocks: [],
                  blockReferences: ['prosconsBlok'],
                },
                { name: 'tags', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Authors',
          description: 'Bylines shown on the page. Pick existing authors.',
          admin: { condition: isArticle },
          fields: [
            {
              type: 'row',
              fields: [
                authorField('author', 'Written by', 'Main author or authors.'),
                authorField('editor', 'Edited by', 'Editors.'),
              ],
            },
            {
              type: 'row',
              fields: [
                authorField('reviewer', 'Reviewed by', 'Expert reviewers.'),
                authorField('dataReviewer', 'Data reviewed by', 'Data and fact checkers.'),
              ],
            },
          ],
        },
        {
          label: 'Page settings',
          admin: { condition: showWhen({ field: 'template', notIn: ['legal'] }) },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'productType',
                  type: 'select',
                  options: productTypeOptions,
                  admin: {
                    width: '50%',
                    description: 'Insurance product; picks the quiz and carrier data.',
                  },
                },
                {
                  name: 'layout',
                  type: 'select',
                  options: pageLayoutOptions,
                  defaultValue: 'fixed-width',
                  // One option, which the site does not read: hidden from editors (§28).
                  admin: { width: '50%', hidden: true },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'State targeting',
              admin: { initCollapsed: true, condition: isArticle },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'statePage',
                      label: 'This is a state page',
                      type: 'checkbox',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'stateList',
                      label: 'State',
                      type: 'text',
                      admin: {
                        width: '50%',
                        description: 'Two-letter state code, e.g. TX. Filters carrier data.',
                        condition: showWhen({
                          any: [
                            { field: 'statePage', from: 'siblings', truthy: true },
                            { field: 'stateList', from: 'siblings', truthy: true },
                          ],
                        }),
                      },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Last updated date',
              admin: { initCollapsed: true, condition: isArticle },
              fields: [
                {
                  name: 'lastEditorialUpdate',
                  type: 'date',
                  // A copy has not been reviewed yet: it shows its own last save until it is.
                  hooks: { beforeDuplicate: [() => null] },
                  admin: {
                    date: { pickerAppearance: 'dayAndTime' },
                    description: 'Date of the last real editorial review, shown to readers.',
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'disableLastUpdated',
                      label: 'Hide the last updated date',
                      type: 'checkbox',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'showLastUpdatedBelowHero',
                      label: 'Show it below the hero',
                      type: 'checkbox',
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Related articles',
              admin: { initCollapsed: true, condition: isArticle },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'relatedMode',
                      label: 'Choose articles',
                      type: 'select',
                      options: relatedModeOptions,
                      defaultValue: 'auto',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'relatedCardLayout',
                      label: 'Card layout',
                      type: 'select',
                      options: relatedCardLayoutOptions,
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  name: 'manualRelatedArticles',
                  label: 'Articles',
                  type: 'relationship',
                  relationTo: 'pages',
                  hasMany: true,
                  ...studioFilter({ template: { in: ARTICLE } }),
                  admin: { condition: showWhen({ field: 'relatedMode', in: ['manual'] }) },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Legacy (from Storyblok)',
              admin: {
                initCollapsed: true,
                condition: isArticle,
                description: 'Kept from Storyblok so nothing is lost. Not shown on the site.',
              },
              fields: [listItemsField('tags')],
            },
          ],
        },
        seoTab,
      ],
    },
    ...publishingFields,
    legacyIdField,
    {
      name: 'contentSize',
      label: 'Size',
      type: 'number',
      admin: {
        readOnly: true,
        description: 'Size of the page content in bytes, calculated on every save.',
        // A list column only: not a form field.
        components: { Field: false, Cell: '/admin/SizeCell#SizeCell' },
      },
    },
  ],
};
