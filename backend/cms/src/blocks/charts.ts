import { blockDbName } from './dbName';
import type { Block, Field } from 'payload';

import { chartLayoutOptions } from '../fields/options';
import { richText } from '../fields/richText';
import { INLINE_LINK_HINT } from '../fields/shared';

/**
 * Chart colors are either a design token (primary_400, secondary_50, neutrals_200, ...) or,
 * where Storyblok's native-color-picker was used, a hex value like #0067FF.
 */
const colorField = (name: string): Field => ({
  name,
  type: 'text',
  admin: { description: 'Color token (e.g. primary_400) or hex (#0067FF).' },
});

const chartHeaderFields: Field[] = [
  { name: 'title', type: 'text' },
  {
    name: 'fieldName',
    type: 'text',
    admin: { description: 'Internal name to identify this chart in the editor.' },
  },
  richText({ name: 'description' }),
];

export const ChartBarHorizontal: Block = {
  slug: 'chartBarHorizontal',
  dbName: blockDbName('chart_bar'),
  interfaceName: 'ChartBarHorizontalBlock',
  labels: { singular: 'Bar Chart', plural: 'Bar Charts' },
  fields: [
    ...chartHeaderFields,
    {
      type: 'row',
      fields: [
        {
          name: 'chartLayout',
          type: 'select',
          options: chartLayoutOptions,
          admin: { width: '33%' },
        },
        { name: 'xAxisLabel', type: 'text', admin: { width: '33%' } },
        {
          name: 'showValues',
          type: 'checkbox',
          admin: { width: '33%', style: { alignSelf: 'flex-end' } },
        },
      ],
    },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Bar', plural: 'Bars' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, admin: { width: '40%' } },
            { name: 'value', type: 'number', admin: { width: '30%' } },
            { ...colorField('color'), admin: { width: '30%' } } as Field,
          ],
        },
      ],
    },
    { name: 'footnote', type: 'textarea', admin: { description: INLINE_LINK_HINT } },
  ],
};

export const ChartBarGrouped: Block = {
  slug: 'chartBarGrouped',
  dbName: blockDbName('chart_grouped'),
  interfaceName: 'ChartBarGroupedBlock',
  labels: { singular: 'Grouped Bar Chart', plural: 'Grouped Bar Charts' },
  fields: [
    ...chartHeaderFields,
    {
      type: 'row',
      fields: [
        {
          name: 'chartLayout',
          type: 'select',
          options: chartLayoutOptions,
          admin: { width: '33%' },
        },
        { name: 'xAxisLabel', type: 'text', admin: { width: '33%' } },
        {
          name: 'specialSymbol',
          type: 'text',
          admin: { width: '33%', description: 'e.g. % or $' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'seriesOneLabel', type: 'text', admin: { width: '50%' } },
        { name: 'seriesTwoLabel', type: 'text', admin: { width: '50%' } },
      ],
    },
    { name: 'showValues', type: 'checkbox' },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Group', plural: 'Groups' },
      fields: [
        { name: 'label', type: 'text', required: true },
        {
          type: 'row',
          fields: [
            { name: 'seriesOneValue', type: 'number', admin: { width: '25%' } },
            { ...colorField('seriesOneColor'), admin: { width: '25%' } } as Field,
            { name: 'seriesTwoValue', type: 'number', admin: { width: '25%' } },
            { ...colorField('seriesTwoColor'), admin: { width: '25%' } } as Field,
          ],
        },
      ],
    },
    { name: 'footnote', type: 'textarea', admin: { description: INLINE_LINK_HINT } },
  ],
};

export const ChartCircle: Block = {
  slug: 'chartCircle',
  interfaceName: 'ChartCircleBlock',
  labels: { singular: 'Circle Chart', plural: 'Circle Charts' },
  fields: [
    { name: 'title', type: 'text' },
    richText({ name: 'description' }),
    {
      type: 'row',
      fields: [
        { name: 'specialSymbol', type: 'text', admin: { width: '50%', description: 'e.g. %' } },
        {
          name: 'showLegend',
          type: 'checkbox',
          admin: { width: '50%', style: { alignSelf: 'flex-end' } },
        },
      ],
    },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Segment', plural: 'Segments' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, admin: { width: '40%' } },
            { name: 'value', type: 'number', admin: { width: '30%' } },
            { ...colorField('color'), admin: { width: '30%' } } as Field,
          ],
        },
      ],
    },
    { name: 'footnote', type: 'textarea', admin: { description: INLINE_LINK_HINT } },
  ],
};
