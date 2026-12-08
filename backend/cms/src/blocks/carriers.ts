import { blockDbName, fittedEnumName } from './dbName';
import type { Block } from 'payload';

import { linkField } from '../fields/link';
import { gridColOptions, textAlignOptions, verticalOptions } from '../fields/options';
import { richText } from '../fields/richText';
import { carrierConfigField, listItemsField } from '../fields/shared';
import { CARRIER_CARD_BLOCK_SLUGS } from '@adstia/blocks';
import { studioFilter } from '../lib/studioFilter';

/**
 * Columns of Carrier Cards: Auto (a wrapping row: cards of at least ~18rem share each row), or a
 * fixed 1 to 4. Its own list, not GRID_COLS: the Cards block shares that one and has no Auto.
 */
const CARRIER_CARD_COLUMN_OPTIONS = [
  { label: 'Auto (fit to space)', value: 'auto' },
  ...gridColOptions.map(({ value }) => ({
    label: `${value} column${value === '1' ? '' : 's'}`,
    value,
  })),
];

export const CarrierCardWrapper: Block = {
  slug: 'carrierCardWrapper',
  dbName: blockDbName('carrier_cards'),
  interfaceName: 'CarrierCardWrapperBlock',
  labels: { singular: 'Carrier Cards', plural: 'Carrier Cards' },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'cardGrid',
          label: 'Columns',
          type: 'select',
          enumName: fittedEnumName('card_grid'),
          options: CARRIER_CARD_COLUMN_OPTIONS,
          admin: {
            width: '50%',
            description:
              'Auto fits as many cards in a row as the space allows. A number is the most per row on wide screens. Phones always show one per row. Empty: 1.',
          },
        },
        {
          name: 'textAlign',
          label: 'Text align',
          type: 'select',
          enumName: fittedEnumName('text_align'),
          options: textAlignOptions,
          admin: { width: '50%', description: 'Of the headline and description.' },
        },
      ],
    },
    { name: 'headline', type: 'text' },
    { name: 'description', type: 'textarea' },
    {
      name: 'carrierCard',
      label: 'Cards',
      type: 'blocks',
      blocks: [],
      blockReferences: [...CARRIER_CARD_BLOCK_SLUGS],
    },
  ],
};

export const DetailedCarrierCardItem: Block = {
  slug: 'DetailedCarrierCardItem',
  dbName: blockDbName('detailed_card'),
  interfaceName: 'DetailedCarrierCardItemBlock',
  labels: { singular: 'Detailed Carrier Card', plural: 'Detailed Carrier Cards' },
  fields: [
    carrierConfigField(),
    {
      name: 'carrierReference',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: true,
      ...studioFilter({ template: { equals: 'carrier' } }),
    },
    { name: 'carrierLogo', type: 'upload', relationTo: 'media' },
    { name: 'cardExpanded', type: 'checkbox' },
    richText({ name: 'editorial_overview', label: 'Editorial overview' }),
    listItemsField('bestForTags', 'Best for tags'),
    { name: 'prosCons', type: 'blocks', blocks: [], blockReferences: ['prosconsBlok'] },
  ],
};

export const ShortCarrierCardItem: Block = {
  slug: 'shortCarrierCardItem',
  dbName: blockDbName('short_card'),
  interfaceName: 'ShortCarrierCardItemBlock',
  labels: { singular: 'Short Carrier Card', plural: 'Short Carrier Cards' },
  fields: [
    carrierConfigField(),
    {
      name: 'carrierReference',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: true,
      ...studioFilter({ template: { equals: 'carrier' } }),
    },
    { name: 'carrierLogo', type: 'upload', relationTo: 'media' },
    richText({ name: 'description' }),
    { name: 'prosCons', type: 'blocks', blocks: [], blockReferences: ['prosconsBlok'] },
  ],
};

export const CarrierCardSmall: Block = {
  slug: 'carrierCardSmall',
  dbName: blockDbName('small_card'),
  interfaceName: 'CarrierCardSmallBlock',
  labels: { singular: 'Small Carrier Card', plural: 'Small Carrier Cards' },
  fields: [
    // In Storyblok this component stores the smart-carrier-select value under "carrierName".
    carrierConfigField('carrierName'),
    { name: 'logo', type: 'upload', relationTo: 'media' },
    richText({ name: 'description' }),
    { name: 'ButtonText', label: 'Button text', type: 'text' },
    linkField({ name: 'buttonURL', label: 'Button URL' }),
  ],
};

export const SmallCarrierCardGrid: Block = {
  slug: 'smallCarrierCardGrid',
  dbName: blockDbName('small_card_grid'),
  interfaceName: 'SmallCarrierCardGridBlock',
  labels: { singular: 'Small Carrier Card Grid', plural: 'Small Carrier Card Grids' },
  fields: [
    {
      name: 'smallCarrierCard',
      label: 'Cards',
      type: 'blocks',
      blocks: [],
      blockReferences: ['carrierCardSmall'],
    },
  ],
};

export const MapCarrierCardItem: Block = {
  slug: 'mapCarrierCardItem',
  dbName: blockDbName('map_card'),
  interfaceName: 'MapCarrierCardItemBlock',
  labels: { singular: 'Carrier Map Card', plural: 'Carrier Map Cards' },
  fields: [carrierConfigField()],
};

export const ReviewsCarrierCardItem: Block = {
  slug: 'reviewsCarrierCardItem',
  dbName: blockDbName('reviews_card'),
  interfaceName: 'ReviewsCarrierCardItemBlock',
  labels: { singular: 'Carrier Reviews Card', plural: 'Carrier Reviews Cards' },
  fields: [carrierConfigField()],
};

export const ComparisonCarrierCard: Block = {
  slug: 'comparisonCarrierCard',
  dbName: blockDbName('comparison_card'),
  interfaceName: 'ComparisonCarrierCardBlock',
  labels: { singular: 'Carrier Comparison', plural: 'Carrier Comparisons' },
  fields: [
    {
      // Storyblok "carrier-comparison" plugin field (name kept as-is, sic).
      name: 'comparsionItems',
      label: 'Carriers to compare',
      type: 'group',
      fields: [
        {
          name: 'carriers',
          type: 'text',
          hasMany: true,
          admin: { description: 'Carrier paths, e.g. /car-insurance/companies/geico' },
        },
        {
          name: 'vertical',
          type: 'select',
          options: verticalOptions,
          enumName: fittedEnumName('vertical'), // 63-char identifier limit
        },
      ],
    },
  ],
};
