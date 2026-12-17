import { blockDbName, fittedEnumName } from './dbName';
import type { Block } from 'payload';

import { listLayout } from '../fields/layout';
import { sectionBgColorOptions, sectionPaddingOptions } from '../fields/options';
import { richText } from '../fields/richText';
import { INNER_SECTION_BLOCK_SLUGS } from '@adstia/blocks';

export const PageSection: Block = {
  slug: 'pageSection',
  dbName: blockDbName('page_sec'),
  interfaceName: 'PageSectionBlock',
  labels: { singular: 'Page Section', plural: 'Page Sections' },
  fields: [
    { name: 'title', type: 'text' },
    {
      type: 'row',
      fields: [
        {
          name: 'bgColor',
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
    richText({ name: 'paragraph', blocks: 'full' }),
    {
      name: 'innerSection',
      type: 'blocks',
      blocks: [],
      blockReferences: [...INNER_SECTION_BLOCK_SLUGS],
    },
    // How the inner blocks sit (studio-admin.md §28). Empty: one per row, as before.
    listLayout({
      columnsDescription: 'Default: one per row.',
      enumNames: {
        columns: fittedEnumName('card_grid'),
        gap: fittedEnumName('gap'),
        align: fittedEnumName('items_align'),
      },
    }),
  ],
};

export const HomeHeroSection: Block = {
  slug: 'homeHeroSection',
  dbName: blockDbName('home_hero'),
  interfaceName: 'HomeHeroSectionBlock',
  labels: { singular: 'Home Hero', plural: 'Home Heroes' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'subheading', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
};
