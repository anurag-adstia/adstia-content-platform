import type { CollectionSlug, GroupField } from 'payload';

import { showWhen } from '../lib/showWhen';

/** Collections that internal links (link fields and rich-text links) can point to. */
export const LINKABLE_COLLECTIONS: CollectionSlug[] = ['pages', 'authors'];

type LinkFieldArgs = {
  name: string;
  label?: string;
};

/**
 * Replacement for Storyblok's "multilink" field.
 *
 * Storyblok `linktype: "story"` maps to `type: "reference"` (a relationship to the target
 * document), and `linktype: "url"` maps to `type: "custom"` (a plain URL).
 */
export const linkField = ({ name, label }: LinkFieldArgs): GroupField => ({
  name,
  label,
  type: 'group',
  admin: { hideGutter: true },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'radio',
          defaultValue: 'reference',
          options: [
            { label: 'Internal page', value: 'reference' },
            { label: 'Custom URL', value: 'custom' },
          ],
          admin: { layout: 'horizontal', width: '50%' },
        },
        {
          name: 'newTab',
          label: 'Open in new tab',
          type: 'checkbox',
          admin: { width: '50%', style: { alignSelf: 'flex-end' } },
        },
      ],
    },
    {
      name: 'reference',
      type: 'relationship',
      relationTo: LINKABLE_COLLECTIONS,
      admin: { condition: showWhen({ field: 'type', from: 'siblings', in: ['reference'] }) },
    },
    {
      name: 'url',
      label: 'URL',
      type: 'text',
      admin: { condition: showWhen({ field: 'type', from: 'siblings', in: ['custom'] }) },
    },
    {
      name: 'anchor',
      type: 'text',
      admin: { description: 'Optional anchor, without the #.' },
    },
  ],
});
