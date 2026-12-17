import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { fitProblem } from '@/studio/lib/clipboard';
import { addableBlocks } from '@/studio/lib/lists';
import { withAllowedSections, type StudioPageType } from '@/studio/lib/pageTypes';

import { schema } from '../fixtures/schema';

const type = { allowedBlocks: ['hero', 'faq'] } as unknown as StudioPageType;
const body: StudioField = {
  name: 'body',
  type: 'blocks',
  blocks: ['hero', 'faq', 'logoCarousel'],
} as StudioField;

describe('sections a page type allows', () => {
  it('keeps a section already on the page selectable, but offers only allowed ones to add', () => {
    const [field] = withAllowedSections([body], type, [{ blockType: 'logoCarousel' }]);
    expect(field!.blocks).toEqual(['hero', 'faq', 'logoCarousel']);
    expect(addableBlocks(field!)).toEqual(['hero', 'faq']);
  });

  it('refuses to paste a section the type does not allow, even one already on the page', () => {
    const [field] = withAllowedSections([body], type, [{ blockType: 'logoCarousel' }]);
    const thing = { kind: 'block', block: { blockType: 'logoCarousel', id: 'x' } } as never;
    expect(fitProblem(schema, thing, { list: field!, length: 1 })).toMatch(/cannot go here/);
  });

  it('adds every block a field accepts when its page type allows all', () => {
    expect(addableBlocks(withAllowedSections([body], null, [])[0]!)).toEqual(body.blocks);
  });
});
