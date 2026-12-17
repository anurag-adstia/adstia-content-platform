import type { StudioSchema } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { collectReferences, referenceOf } from '@/studio/lib/references';

const schema: StudioSchema = {
  version: 't',
  siteSettings: [],
  authors: [],
  collections: {},
  pages: [
    { type: 'relationship', name: 'site', hidden: true, system: 'x', relationTo: 'sites' },
    { type: 'relationship', name: 'author', relationTo: 'authors', hasMany: true },
    {
      type: 'tabs',
      tabs: [
        {
          name: 'seo',
          fields: [{ type: 'upload', name: 'image', relationTo: 'media' }],
        },
      ],
    },
    { type: 'blocks', name: 'sections', blocks: ['card'] },
    { type: 'richText', name: 'content', blocks: ['card'] },
  ],
  blocks: {
    card: {
      slug: 'card',
      labels: { singular: 'Card', plural: 'Cards' },
      fields: [
        { type: 'upload', name: 'logo', relationTo: 'media' },
        { type: 'relationship', name: 'link', relationTo: ['pages', 'authors'] },
      ],
    },
  },
};

describe('collectReferences', () => {
  it('finds ids in fields, tabs, blocks and blocks inside rich text, but not system fields', () => {
    const doc = {
      site: 1,
      author: [3, 4],
      seo: { image: 9 },
      sections: [{ blockType: 'card', logo: 10, link: { relationTo: 'pages', value: 2 } }],
      content: {
        root: {
          children: [
            { type: 'block', fields: { blockType: 'card', logo: 11 } },
            // A link to a page and an image, in the text.
            {
              type: 'paragraph',
              children: [
                {
                  type: 'link',
                  fields: { linkType: 'internal', doc: { relationTo: 'pages', value: 7 } },
                },
                { type: 'link', fields: { linkType: 'custom', url: 'https://example.com' } },
              ],
            },
            { type: 'upload', relationTo: 'media', value: 38 },
          ],
        },
      },
    };
    const found = collectReferences(schema, doc);
    expect(Object.fromEntries([...found].map(([key, ids]) => [key, [...ids].sort()]))).toEqual({
      authors: [3, 4],
      media: [10, 11, 38, 9],
      pages: [2, 7],
    });
  });

  it('reads the stored shapes of a relationship value', () => {
    expect(referenceOf({ relationTo: 'media' }, 5)).toEqual({ collection: 'media', id: 5 });
    expect(referenceOf({ relationTo: 'media' }, null)).toBeNull();
    expect(referenceOf({ relationTo: ['pages'] }, 5)).toBeNull();
    expect(referenceOf({ relationTo: ['pages'] }, { relationTo: 'pages', value: 5 })).toEqual({
      collection: 'pages',
      id: 5,
    });
  });
});
