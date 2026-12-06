import { blockDbName } from './dbName';
import type { Block } from 'payload';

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
