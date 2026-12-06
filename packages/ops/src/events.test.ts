import { describe, expect, it } from 'vitest';

import { tagsForEvent, tagsForEvents } from './events.js';

describe('tagsForEvent', () => {
  it('clears the whole site for page changes', () => {
    for (const type of [
      'page.published',
      'page.unpublished',
      'page.deleted',
      'page.moved',
    ] as const) {
      expect(tagsForEvent({ type, siteId: 1, path: '/a' })).toEqual(['site:1']);
    }
  });

  it('clears navigation, redirects and site lookups', () => {
    expect(tagsForEvent({ type: 'nav.changed', siteId: 2 })).toEqual(['nav:2']);
    expect(tagsForEvent({ type: 'redirects.changed', siteId: 2 })).toEqual(['redirects:2']);
    expect(tagsForEvent({ type: 'media.changed', siteId: 2 })).toEqual(['site:2', 'nav:2']);
    expect(tagsForEvent({ type: 'site.changed', siteId: 2 })).toEqual([
      'sites',
      'site:2',
      'nav:2',
      'redirects:2',
    ]);
    expect(tagsForEvent({ type: 'site.changed', siteId: null })).toEqual(['sites']);
    expect(tagsForEvent({ type: 'page.published', siteId: null })).toEqual([]);
  });

  it('dedupes a batch', () => {
    expect(
      tagsForEvents([
        { type: 'page.published', siteId: 1 },
        { type: 'page.moved', siteId: 1 },
        { type: 'nav.changed', siteId: 1 },
      ]),
    ).toEqual(['nav:1', 'site:1']);
  });
});
