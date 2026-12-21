import type { Page, PageType } from '@adstia/types';
import { describe, expect, it } from 'vitest';

import { bodySettings } from '@/components/templates/PageBody';
import { structuredDataOf } from '@/lib/content/pageSchemas';
import { pageTypeKey } from '@/lib/content/pageType';

/** A page's settings come from its page type (dynamic-pages.md §7). */

const type = (data: Partial<PageType>): PageType =>
  ({ id: 9, key: 'landing', name: 'Landing page', ...data }) as PageType;
const page = (data: Partial<Page>): Page => ({ id: 1, name: 'P', ...data }) as Page;

describe('page type defaults', () => {
  const landing = type({
    defaults: {
      pageStyle: 'legal',
      schemaType: 'WebPage',
      blockContext: 'none',
      structuredData: 'collectionPage',
    },
  });

  it('fill the settings a page leaves empty', () => {
    expect(bodySettings(page({ pageType: landing }))).toEqual({
      pageStyle: 'legal',
      blockContext: 'none',
    });
    expect(structuredDataOf(page({ pageType: landing }))).toBe('collectionPage');
  });

  it('give way to the page’s own settings', () => {
    const own = page({ pageType: landing, pageStyle: 'about', structuredData: 'none' });
    expect(bodySettings(own).pageStyle).toBe('about');
    expect(structuredDataOf(own)).toBe('none');
  });

  it('fall back on the old template for a page whose type is not populated', () => {
    expect(bodySettings(page({ pageType: 3, template: 'carrier' }))).toMatchObject({
      pageStyle: 'article',
      blockContext: 'carrier',
    });
    expect(structuredDataOf(page({ pageType: 3, template: 'insurance' }))).toBe('article');
    // Carrier reviews are articles too (their Product comes with them: lib/carriers/pageProduct).
    expect(structuredDataOf(page({ pageType: 3, template: 'carrier' }))).toBe('article');
    expect(structuredDataOf(page({}))).toBe('none');
  });

  it('compare pages by type key', () => {
    expect(pageTypeKey(page({ pageType: type({ key: 'carrier' }) }))).toBe('carrier');
    expect(pageTypeKey(page({ pageType: 3, template: 'legal' }))).toBe('legal');
  });
});
