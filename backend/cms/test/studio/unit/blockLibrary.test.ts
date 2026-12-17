import { describe, expect, it } from 'vitest';

import { blockPlaces, blockTypesIn, blockUsage, libraryBlocks } from '@/studio/lib/blockLibrary';

import { schema } from '../fixtures/schema';

describe('Block library', () => {
  it('names every list a block can be added to, rich text included', () => {
    const places = blockPlaces(schema);
    expect(places.get('homeHeroSection')).toEqual(['Sections']);
    expect(places.get('tabs')).toEqual([
      'Content sections › Blocks',
      'Page section › Inner section',
    ]);
    expect(places.get('logoCarousel')).toEqual([
      'Page section › Inner section',
      'Tabs › Items › Content (rich text)',
    ]);
  });

  it('finds blocks in block lists and inside rich text', () => {
    const page = {
      sections: [{ blockType: 'pageSection', innerSection: [{ blockType: 'tabs', items: [] }] }],
      content: {
        root: { children: [{ type: 'block', fields: { blockType: 'logoCarousel' } }] },
      },
    };
    expect([...blockTypesIn(page)].sort()).toEqual(['logoCarousel', 'pageSection', 'tabs']);
  });

  it('lists each block with its fields and the pages using it, by name', () => {
    const usage = blockUsage([
      { id: 1, name: 'Home', path: '/', sections: [{ blockType: 'homeHeroSection' }] },
      { id: 2, name: '', path: null, sections: [{ blockType: 'homeHeroSection' }] },
    ]);
    const blocks = libraryBlocks(schema, usage);
    expect(blocks.map((block) => block.label)).toEqual([
      'Home hero',
      'Logo carousel',
      'Page section',
      'Tabs',
    ]);
    expect(blocks[0]).toMatchObject({
      fields: [{ label: 'Heading', type: 'text', required: false }],
      pages: [
        { id: 1, name: 'Home', path: '/' },
        { id: 2, name: 'Page #2', path: null },
      ],
    });
    expect(blocks[2]!.fields.map((field) => field.label)).toEqual(['Title', 'Inner section']);
    expect(blocks[1]!.pages).toEqual([]);
  });
});
