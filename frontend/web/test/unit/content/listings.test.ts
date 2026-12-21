import { describe, expect, it } from 'vitest';

import {
  humanizeTag,
  isUnder,
  listingHref,
  pageParam,
  selectListing,
  stringParam,
  visibleTags,
  type ListingSource,
} from '@/lib/content/listings';

const article = (key: string, firstPublishedAt: string, extra: Partial<ListingSource> = {}) =>
  ({
    key,
    collection: 'insurance',
    path: `/car-insurance/${key}`,
    title: key.toUpperCase(),
    firstPublishedAt,
    tags: [],
    authorIds: [],
    ...extra,
  }) satisfies ListingSource;

const articles: ListingSource[] = [
  article('old', '2025-01-01T00:00:00Z', { tags: ['reviews'], authorIds: [1] }),
  article('new', '2026-01-01T00:00:00Z', { tags: ['reviews'], authorIds: [1, 2] }),
  article('carrier', '2025-06-01T00:00:00Z', { collection: 'carrier', tags: ['reviews'] }),
  article('hidden', '2025-09-01T00:00:00Z', { tags: ['exclude-from-lists'], authorIds: [1] }),
  article('plain', '2025-03-01T00:00:00Z'),
];

const keys = (list: { key: string }[]) => list.map((a) => a.key);

describe('selectListing', () => {
  it('sorts by first publish date, newest first', () => {
    expect(keys(selectListing(articles, { perPage: 10 }))).toEqual([
      'new',
      'hidden',
      'carrier',
      'plain',
      'old',
    ]);
  });

  it('filters by tag and collection, as the archive did', () => {
    expect(keys(selectListing(articles, { tag: 'reviews', perPage: 10 }))).toEqual([
      'new',
      'carrier',
      'old',
    ]);
    expect(
      keys(selectListing(articles, { tag: 'reviews', collections: ['insurance'], perPage: 10 })),
    ).toEqual(['new', 'old']);
  });

  it("lists an author's articles without internal tags, as the author page did", () => {
    expect(keys(selectListing(articles, { authorId: 1, skipExcluded: true, perPage: 6 }))).toEqual([
      'new',
      'old',
    ]);
  });

  it('pages, and never lists the listing page itself', () => {
    expect(keys(selectListing(articles, { perPage: 2, page: 2 }))).toEqual(['carrier', 'plain']);
    expect(
      keys(selectListing(articles, { excludePath: '/car-insurance/new', perPage: 1 })),
    ).toEqual(['hidden']);
  });

  it('returns card data only', () => {
    expect(selectListing(articles, { tag: 'reviews', perPage: 1 })[0]).toEqual({
      key: 'new',
      path: '/car-insurance/new',
      title: 'NEW',
      excerpt: undefined,
      imageUrl: undefined,
      imageAlt: undefined,
      lastUpdated: undefined,
    });
  });
});

describe("a folder's root page", () => {
  it('lists only the articles inside its address, subfolders included', () => {
    const inFolder: ListingSource[] = [
      article('gap', '2026-02-01T00:00:00Z', { path: '/car-insurance/types/gap' }),
      article('sr22', '2026-03-01T00:00:00Z', { path: '/car-insurance/types/sr22/how-to' }),
      article('cost', '2026-04-01T00:00:00Z', { path: '/car-insurance/cost/average' }),
      // Same start, another folder: not inside.
      article('typesx', '2026-05-01T00:00:00Z', { path: '/car-insurance/types-explained' }),
      // The root page itself.
      article('root', '2026-06-01T00:00:00Z', { path: '/car-insurance/types' }),
    ];
    expect(keys(selectListing(inFolder, { under: '/car-insurance/types', perPage: 10 }))).toEqual([
      'sr22',
      'gap',
    ]);
    // A trailing slash on the root's address changes nothing.
    expect(keys(selectListing(inFolder, { under: '/car-insurance/types/', perPage: 10 }))).toEqual([
      'sr22',
      'gap',
    ]);
  });

  it('never treats the site root as a folder', () => {
    expect(isUnder('/car-insurance/x', '/')).toBe(false);
    expect(isUnder('/car-insurance/x', '')).toBe(false);
    expect(isUnder('/car-insurance/types/x', '/car-insurance/types')).toBe(true);
    expect(isUnder('/car-insurance/types', '/car-insurance/types')).toBe(false);
  });
});

describe('listing helpers', () => {
  it('shows used tags without internal ones, alphabetically', () => {
    expect(visibleTags(articles)).toEqual(['reviews']);
  });

  it('builds listing links and reads search parameters', () => {
    expect(listingHref('/archive')).toBe('/archive');
    expect(listingHref('/archive', 'car-insurance', 2)).toBe('/archive?tag=car-insurance&page=2');
    expect(humanizeTag('car-insurance')).toBe('Car Insurance');
    expect([pageParam('3'), pageParam('0'), pageParam('x'), pageParam(undefined)]).toEqual([
      3, 1, 1, 1,
    ]);
    expect([stringParam(['a', 'b']), stringParam(''), stringParam(undefined)]).toEqual([
      'a',
      undefined,
      undefined,
    ]);
  });
});
