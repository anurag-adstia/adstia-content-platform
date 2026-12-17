import { describe, expect, it } from 'vitest';

import { editorHref, folderCrumbs } from '@/studio/lib/content';

describe('editorHref', () => {
  it('puts the page under its folder in Content', () => {
    expect(editorHref('ap', 42, '/car-insurance/geico')).toBe(
      '/admin/studio/sites/ap/content/car-insurance/~/42',
    );
    expect(editorHref('ap', 7, '/a/b/c')).toBe('/admin/studio/sites/ap/content/a/b/~/7');
  });

  it('leaves top-level pages, the home page and unknown paths at the root', () => {
    expect(editorHref('ap', 1, '/about')).toBe('/admin/studio/sites/ap/content/~/1');
    expect(editorHref('ap', 1, '/')).toBe('/admin/studio/sites/ap/content/~/1');
    expect(editorHref('ap', 1, null)).toBe('/admin/studio/sites/ap/content/~/1');
    expect(editorHref('ap', 1)).toBe('/admin/studio/sites/ap/content/~/1');
  });
});

describe('editorHref for authors', () => {
  it('keeps authors in the Authors folder, with or without an address yet', () => {
    expect(editorHref('ap', 3, '/authors/jo', 'authors')).toBe(
      '/admin/studio/sites/ap/content/authors/~/3',
    );
    expect(editorHref('ap', 3, null, 'authors')).toBe('/admin/studio/sites/ap/content/authors/~/3');
  });
});

describe('folderCrumbs', () => {
  const folders = [
    { name: 'Car Insurance', path: '/car-insurance' },
    { name: 'Discounts', path: '/car-insurance/discounts' },
  ];

  it('names each folder above the page, outermost first', () => {
    expect(folderCrumbs('/car-insurance/discounts', folders)).toEqual([
      { name: 'Car Insurance', path: '/car-insurance' },
      { name: 'Discounts', path: '/car-insurance/discounts' },
    ]);
  });

  it('falls back to the slug for a folder it does not know', () => {
    expect(folderCrumbs('/car-insurance/new', folders)).toEqual([
      { name: 'Car Insurance', path: '/car-insurance' },
      { name: 'new', path: '/car-insurance/new' },
    ]);
  });

  it('has nothing for a top-level page', () => {
    expect(folderCrumbs(null, folders)).toEqual([]);
  });
});
