import { HOME_SECTION_BLOCK_SLUGS } from '@adstia/blocks';
import type { CollectionConfig, Condition, Field, RelationshipField } from 'payload';

import { contentAccess, studioOnly, publishedOrMember } from '../access/roles';
import { pageLayoutOptions, productTypeOptions } from '../fields/options';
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
import { bodyField, bodySettingsField } from '../fields/pageBody';
import {
  ARTICLE_TEMPLATES,
  articleListFields,
  columnSectionFields,
  contentGroupFields,
  legalTextFields,
  onlyWhen,
  relatedArticlesFields,
} from '../fields/pageParts';
import { richText } from '../fields/richText';
import { breadcrumbsField, heroSectionField, listItemsField } from '../fields/shared';
import { redirectOnMove, requirePathOnPublish, resolvePath, setPublishDates } from '../hooks/paths';
import { showWhen } from '../lib/showWhen';
import { sameSite } from './AiGuides';
import { ADMIN_GROUPS } from './groups';
import { activityHooks } from '../hooks/activity';
import { setContentSize } from '../hooks/contentSize';
import { pageChangeEvents, pageDeleteEvent, snapshotLiveRow } from '../hooks/outbox';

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

/**
 * A template's own content field, which a page with sections no longer shows: hidden then, so
 * editors edit the sections (dynamic-pages.md §6). Phase 4 removes these fields.
 */
const isOldPart = (...templates: Template[]): Condition =>
  showWhen({
    all: [
      { field: 'template', in: templates },
      { field: 'body', falsy: true },
    ],
  });

const ARTICLE: Template[] = [...ARTICLE_TEMPLATES];
const isArticle = isTemplate(...ARTICLE);

/** Legacy `contentSectionWrapper`: groups of blocks sharing one background. */
const contentSectionsField: Field = {
  name: 'contentSections',
  label: 'Content sections',
  type: 'array',
  labels: { singular: 'Section group', plural: 'Section groups' },
  admin: {
    condition: isOldPart(...ARTICLE),
    description: 'The body of the page. Each group shares one background; add blocks inside it.',
  },
  fields: contentGroupFields,
};

const aboutSectionsField: Field = {
  name: 'aboutSections',
  label: 'Sections',
  type: 'array',
  dbName: 'about_secs', // keep Postgres identifiers under 63 chars
  labels: { singular: 'Section group', plural: 'Section groups' },
  admin: { condition: isOldPart('about') },
  fields: columnSectionFields('about_secs_items'),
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
            bodyField,
            bodySettingsField,
            {
              ...heroSectionField,
              admin: { condition: isOldPart('about', 'blog', 'archive', ...ARTICLE) },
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
              admin: { condition: isOldPart('home') },
            },
            aboutSectionsField,
            {
              name: 'articleListing',
              type: 'array',
              labels: { singular: 'Article list', plural: 'Article lists' },
              admin: { condition: isOldPart('blog') },
              fields: articleListFields,
            },
            {
              name: 'tagArchive',
              type: 'group',
              admin: { condition: isOldPart('archive') },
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
                condition: isOldPart(...ARTICLE),
                description: 'Optional sections shown above the content sections.',
              },
            },
            contentSectionsField,
            // Legal template
            // The title stays: it is the page's title.
            ...legalTextFields(legalRequired).map((field) =>
              onlyWhen(
                field,
                'name' in field && field.name === 'title'
                  ? isTemplate('legal')
                  : isOldPart('legal'),
              ),
            ),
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
                      // On a page with sections: the Article body's own setting.
                      admin: { width: '50%', condition: isOldPart(...ARTICLE) },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Related articles',
              // On a page with sections: the Article body's own settings.
              admin: { initCollapsed: true, condition: isOldPart(...ARTICLE) },
              fields: [...relatedArticlesFields(ARTICLE)],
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
