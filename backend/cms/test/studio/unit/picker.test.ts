import { describe, expect, it } from 'vitest';

import { pickerGroups } from '@/studio/components/editor/lists/BlockPicker';

import { schema } from '../fixtures/schema';

const shown = (allowed: string[], search = '') =>
  pickerGroups(schema, allowed, search).map(({ group, blocks }) => [
    group,
    blocks.map((block) => block.slug),
  ]);

describe('pickerGroups', () => {
  it('lists only the allowed blocks, by group, sorted by label', () => {
    expect(shown(['tabs', 'pageSection', 'logoCarousel', 'homeHeroSection'])).toEqual([
      ['Content', ['logoCarousel', 'tabs']],
      ['Page sections', ['homeHeroSection', 'pageSection']],
    ]);
    expect(shown(['tabs'])).toEqual([['Content', ['tabs']]]);
  });

  it('searches labels and slugs, ignoring case', () => {
    const all = ['tabs', 'pageSection', 'logoCarousel', 'homeHeroSection'];
    expect(shown(all, 'HERO')).toEqual([['Page sections', ['homeHeroSection']]]);
    expect(shown(all, 'logoCar')).toEqual([['Content', ['logoCarousel']]]);
    expect(shown(all, 'nothing')).toEqual([]);
  });

  it('skips blocks the schema does not know', () => {
    expect(shown(['missingBlock', 'tabs'])).toEqual([['Content', ['tabs']]]);
  });
});
