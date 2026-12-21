import { blockDbName } from './dbName';
import type { Block } from 'payload';

import {
  articleListFields,
  columnSectionFields,
  contentGroupFields,
  legalTextFields,
  relatedArticlesFields,
} from '../fields/pageParts';
import { heroSectionField } from '../fields/shared';

/**
 * The parts of a page as section blocks (dynamic-pages.md §3). Their fields are the page's own
 * field sets (fields/pageParts.ts), so moving a page onto them (Phase 3) is a copy. They read
 * the page (authors, dates, breadcrumbs, the request's ?tag= and ?page=) on the website through
 * the block context; the editor sets only what belongs to the part.
 */

export const Hero: Block = {
  slug: 'hero',
  dbName: blockDbName('hero'),
  interfaceName: 'HeroBlock',
  labels: { singular: 'Hero', plural: 'Heroes' },
  // What it shows of the page (bylines, dates, breadcrumbs) comes from the page.
  fields: heroSectionField.fields,
};

export const ArticleBody: Block = {
  slug: 'articleBody',
  dbName: blockDbName('article'),
  interfaceName: 'ArticleBodyBlock',
  labels: { singular: 'Article body', plural: 'Article bodies' },
  fields: [
    {
      name: 'groups',
      label: 'Section groups',
      type: 'array',
      labels: { singular: 'Section group', plural: 'Section groups' },
      admin: {
        description:
          'Each group shares one background and has its own table of contents and related articles.',
      },
      fields: contentGroupFields,
    },
    {
      name: 'showLastUpdatedBelowHero',
      label: 'Show the bylines and dates at the top of each group',
      type: 'checkbox',
    },
    {
      type: 'collapsible',
      label: 'Related articles',
      admin: { initCollapsed: true },
      fields: relatedArticlesFields(),
    },
  ],
};

export const ArticleHub: Block = {
  slug: 'articleHub',
  dbName: blockDbName('hub'),
  interfaceName: 'ArticleHubBlock',
  labels: { singular: 'Article hub', plural: 'Article hubs' },
  fields: [
    {
      name: 'lists',
      label: 'Article lists',
      type: 'array',
      labels: { singular: 'Article list', plural: 'Article lists' },
      admin: {
        description:
          'Each list shows the newest articles with its tag. With ?tag= in the address, or with no lists, all articles show, 12 a page.',
      },
      fields: articleListFields,
    },
  ],
};

export const ArticleArchive: Block = {
  slug: 'articleArchive',
  dbName: blockDbName('archive'),
  interfaceName: 'ArticleArchiveBlock',
  labels: { singular: 'Article archive', plural: 'Article archives' },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'perPage',
          label: 'Articles per page',
          type: 'number',
          min: 1,
          max: 50,
          defaultValue: 10,
          admin: { width: '50%' },
        },
        {
          name: 'onlyType',
          label: 'Only pages of type',
          type: 'relationship',
          relationTo: 'page-types',
          admin: { width: '50%', description: 'Empty: every article.' },
        },
        {
          // Replaced by onlyType; removed in dynamic-pages.md Phase 4b.
          name: 'onlyTemplate',
          type: 'select',
          options: [
            { label: 'Insurance guide', value: 'insurance' },
            { label: 'Carrier review', value: 'carrier' },
          ],
          admin: { hidden: true },
        },
      ],
    },
    {
      // A folder's root page (/car-insurance/types) lists what is inside it.
      name: 'onlyUnder',
      label: 'Only articles inside this page’s address',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'For a folder’s main page: on /car-insurance/types it lists /car-insurance/types/… only (subfolders too). New articles there appear by themselves.',
      },
    },
  ],
};

export const LegalText: Block = {
  slug: 'legalText',
  dbName: blockDbName('legal'),
  interfaceName: 'LegalTextBlock',
  labels: { singular: 'Legal text', plural: 'Legal texts' },
  fields: legalTextFields(),
};

export const ColumnSection: Block = {
  slug: 'columnSection',
  dbName: blockDbName('columns'),
  interfaceName: 'ColumnSectionBlock',
  labels: { singular: 'Column section', plural: 'Column sections' },
  fields: columnSectionFields(blockDbName('col_items')),
};
