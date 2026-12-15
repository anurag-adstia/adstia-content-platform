import { CONTENT_SECTION_BLOCK_SLUGS } from '@adstia/blocks';
import type { ArrayField, Condition, Field, TextFieldSingleValidation } from 'payload';

import {
  aboutSectionLayoutOptions,
  colTypeOptions,
  headlineSizeOptions,
  listArticleLayoutOptions,
  relatedCardLayoutOptions,
  relatedModeOptions,
  sectionBgColorOptions,
  sectionPaddingOptions,
  textAlignOptions,
} from './options';
import { richText } from './richText';
import { studioFilter } from '../lib/studioFilter';
import { showWhen } from '../lib/showWhen';

/**
 * Field sets of the page's parts, shared by the page's own fields and by the section blocks
 * that replace them (dynamic-pages.md §3). One definition, so a part has the same fields
 * wherever it is edited. Changing one changes both: check the migration it generates.
 */

/**
 * The templates whose pages are articles (related articles, archive). Temporary: page types
 * replace templates in dynamic-pages.md Phase 4.
 */
export const ARTICLE_TEMPLATES = ['insurance', 'carrier'] as const;

/** Shows a field only when `condition` holds, keeping its other admin options. */
export const onlyWhen = <F extends Field>(field: F, condition: Condition): F =>
  ({ ...field, admin: { ...field.admin, condition } }) as F;

/** A group of content blocks sharing one background (legacy `contentSectionWrapper`). */
export const contentGroupFields: Field[] = [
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
    admin: {
      description:
        'The table of contents lists the Content Sections with "Include in table of contents" ticked (shown as "Contents ·" here), by their H2 heading. Add a Quick Facts block for a facts box.',
    },
    blocks: [],
    blockReferences: [...CONTENT_SECTION_BLOCK_SLUGS],
  },
];

/**
 * One row of columns (legacy about-page `sectionWrapper`). `itemsDbName` names the sections'
 * table: the page's own field keeps its short name, a block derives one from its table.
 */
export const columnSectionFields = (itemsDbName: ArrayField['dbName']): Field[] => [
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
    dbName: itemsDbName,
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
];

/** One list on the knowledge hub: the newest articles with a tag. */
export const articleListFields: Field[] = [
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
];

/** A legal text: title, subtitle, dates and the text itself. */
export const legalTextFields = (titleValidate?: TextFieldSingleValidation): Field[] => [
  { name: 'title', type: 'text', ...(titleValidate && { validate: titleValidate }) },
  { name: 'subtitle', type: 'textarea' },
  {
    type: 'row',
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
  richText({ name: 'content', blocks: 'full' }),
];

/**
 * How related articles are chosen. Manual picks are pages of an article type (dynamic-pages.md §7).
 */
export const relatedArticlesFields = (): Field[] => [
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
    ...studioFilter({ 'pageType.article': { equals: true } }),
    admin: { condition: showWhen({ field: 'relatedMode', from: 'siblings', in: ['manual'] }) },
  },
];
