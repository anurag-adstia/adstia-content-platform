import { describe, expect, it } from 'vitest';

import { isSiteWide, parseContentQuery } from './content';
import { parseActionRequest, refusal } from './contentActions';

const parse = (query: string) => parseContentQuery(new URLSearchParams(query));

describe('parseContentQuery', () => {
  it('needs a site', () => {
    expect(parse('')).toBeNull();
    expect(parse('site=abc')).toBeNull();
    expect(parse('site=0')).toBeNull();
  });

  it('reads a folder list with defaults', () => {
    expect(parse('site=3&folder=/car-insurance/companies')).toEqual({
      site: 3,
      folderPath: '/car-insurance/companies',
      search: null,
      template: null,
      status: null,
      author: null,
      editor: null,
      ids: null,
      sort: 'name',
      all: false,
      offset: 0,
    });
  });

  it('drops anything malformed instead of passing it on', () => {
    const query = parse(
      "site=3&folder=/x/../y&q=a&template=a'b&status=gone&author=-1&editor=1e3&sort=evil&offset=x",
    )!;
    expect(query).toMatchObject({
      folderPath: null,
      search: null,
      template: null,
      status: null,
      author: null,
      editor: null,
      sort: 'name',
      offset: 0,
    });
  });

  it('keeps searches of two characters or more, trimmed and capped', () => {
    expect(parse('site=1&q=%20ab%20')!.search).toBe('ab');
    expect(parse(`site=1&q=${'x'.repeat(300)}`)!.search).toHaveLength(100);
  });

  it('reads favourites as ids, dropping bad ones', () => {
    expect(parse('site=1&ids=4,x,7,,0')!.ids).toEqual([4, 7]);
    expect(parse('site=1&ids=')!.ids).toEqual([]);
  });

  it('is site-wide with a search, a filter or favourites', () => {
    expect(isSiteWide(parse('site=1&folder=/a')!)).toBe(false);
    expect(isSiteWide(parse('site=1&q=ab')!)).toBe(true);
    expect(isSiteWide(parse('site=1&status=draft')!)).toBe(true);
    expect(isSiteWide(parse('site=1&ids=')!)).toBe(true);
    expect(isSiteWide(parse('site=1&all=1')!)).toBe(true);
  });
});

describe('parseActionRequest', () => {
  const item = { collection: 'pages', id: 4 };

  it('accepts the four actions and removes duplicates', () => {
    expect(parseActionRequest({ action: 'publish', items: [item, item] })).toEqual({
      action: 'publish',
      items: [item],
      folder: null,
    });
    expect(parseActionRequest({ action: 'move', items: [item], folder: 9 })).toMatchObject({
      folder: 9,
    });
  });

  it('refuses bad requests', () => {
    expect(parseActionRequest(null)).toHaveProperty('error');
    expect(parseActionRequest({ action: 'archive', items: [item] })).toHaveProperty('error');
    expect(parseActionRequest({ action: 'publish', items: [] })).toHaveProperty('error');
    expect(
      parseActionRequest({ action: 'publish', items: [{ collection: 'users', id: 1 }] }),
    ).toHaveProperty('error');
    expect(
      parseActionRequest({ action: 'publish', items: [{ collection: 'pages', id: '1' }] }),
    ).toHaveProperty('error');
    expect(
      parseActionRequest({
        action: 'publish',
        items: Array.from({ length: 101 }, (_, id) => ({ collection: 'pages', id: id + 1 })),
      }),
    ).toHaveProperty('error');
    expect(parseActionRequest({ action: 'move', items: [item], folder: 'x' })).toHaveProperty(
      'error',
    );
  });
});

describe('refusal', () => {
  it('uses the field message, then the status', () => {
    expect(refusal({ data: { errors: [{ message: 'Not empty.' }] } }, 'delete')).toBe('Not empty.');
    expect(refusal({ status: 403 }, 'delete')).toBe('You may not delete this.');
    expect(refusal({ status: 404 }, 'move')).toMatch(/Not found/);
    expect(refusal(new Error('boom'), 'move')).toBe('boom');
  });
});
