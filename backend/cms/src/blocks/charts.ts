import { blockDbName } from './dbName';
import type { Block, Field } from 'payload';

import { chartLayoutOptions } from '../fields/options';
import { richText } from '../fields/richText';

/**
 * Chart colors are a hex value like #077DFF, picked from the brand palette in the studio
 * (studio/lib/palette.ts). Older ones may be a design token (primary_400, neutrals_200, ...).
 */
const colorField = (name: string): Field => ({
  name,
  type: 'text',
  custom: { studio: { appearance: 'color' } },
  admin: { description: 'Hex colour (#077DFF) or color token (e.g. primary_400).' },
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
    richText({ name: 'footnote' }),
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
    richText({ name: 'footnote' }),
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
    richText({ name: 'footnote' }),
  ],
};
