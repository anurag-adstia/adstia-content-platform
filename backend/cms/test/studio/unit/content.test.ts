import { describe, expect, it } from 'vitest';

import {
  contentHref,
  contentParams,
  folderOfPath,
  folderPathOf,
  isSiteWide,
  summarize,
  viewOf,
} from '@/studio/lib/content';

describe('folderPathOf', () => {
  it('turns route segments into a folder path', () => {
    expect(folderPathOf(undefined)).toBeNull();
    expect(folderPathOf(['car-insurance', 'types'])).toBe('/car-insurance/types');
    expect(folderPathOf(['..', 'x'])).toBeUndefined();
    expect(folderPathOf(['Car'])).toBeUndefined();
  });
});

describe('viewOf / contentHref', () => {
  it('reads the query string with defaults, and writes it back without them', () => {
    const view = viewOf({ q: 'geico', status: 'changed', sort: 'updated', fav: '1', author: '4' });
    expect(view).toEqual({
      q: 'geico',
      template: '',
      status: 'changed',
      author: 4,
      editor: null,
      sort: 'updated',
      favorites: true,
    });
    expect(contentHref('ap', '/guides', view)).toBe(
      '/admin/studio/sites/ap/content/guides?q=geico&status=changed&author=4&sort=updated&fav=1',
    );
    expect(contentHref('ap', null, viewOf({}))).toBe('/admin/studio/sites/ap/content');
  });

  it('drops unknown values', () => {
    expect(viewOf({ status: 'gone', sort: 'evil', author: '-3', template: "a'b" })).toMatchObject({
      status: '',
      sort: 'name',
      author: null,
      template: '',
    });
  });
});

describe('contentParams', () => {
  it('asks the CMS for the folder, or the whole site when searching', () => {
    const view = viewOf({ q: ' a ' });
    expect(isSiteWide(view)).toBe(false); // one character is not a search yet
    expect(contentParams(view, '/guides', [])).toMatchObject({ folder: '/guides', q: null });
    expect(isSiteWide(viewOf({ q: 'ab' }))).toBe(true);
    expect(contentParams(viewOf({ fav: '1' }), null, [3, 4]).ids).toEqual([3, 4]);
  });
});

describe('summarize', () => {
  it('counts what was done and lists notes and refusals by name', () => {
    const names: Record<string, string> = {
      'pages:1': 'Alpha',
      'pages:2': 'Beta',
      'folders:3': 'Guides',
    };
    const summary = summarize(
      'move',
      [
        { collection: 'pages', id: 1, ok: true },
        { collection: 'pages', id: 2, ok: true, note: 'Moved in the draft.' },
        { collection: 'folders', id: 3, ok: false, message: 'A folder cannot be inside itself.' },
      ],
      (collection, id) => names[`${collection}:${id}`]!,
    );
    expect(summary).toEqual({
      done: '1 moved.',
      details: [
        { name: 'Beta', ok: true, text: 'Moved in the draft.' },
        { name: 'Guides', ok: false, text: 'A folder cannot be inside itself.' },
      ],
      failed: 1,
    });
  });
});

describe('folderOfPath', () => {
  it("gives a page's folder, or the top level", () => {
    expect(folderOfPath('/car-insurance/types/geico')).toBe('/car-insurance/types');
    expect(folderOfPath('/about')).toBeNull();
    expect(folderOfPath('/')).toBeNull();
    expect(folderOfPath(null)).toBeNull();
  });
});
