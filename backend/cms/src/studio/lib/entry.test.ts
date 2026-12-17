import { describe, expect, it } from 'vitest';

import { isPageCreate, pageFormHref, studioRedirect } from './entry';

const at = (path: string) => new URL(path, 'https://cms.example.com');

describe('opening a page in Payload’s admin (studio-in-admin.md §3)', () => {
  it('sends a page’s edit address to the studio', () => {
    expect(studioRedirect(at('/admin/collections/pages/42'))).toBe('/admin/studio/pages/42');
    expect(studioRedirect(at('/admin/collections/pages/42/'))).toBe('/admin/studio/pages/42');
  });

  it('leaves "Edit as form" in Payload', () => {
    expect(studioRedirect(at(pageFormHref(42)))).toBeNull();
    expect(studioRedirect(at('/admin/collections/pages/42?form=1&x=2'))).toBeNull();
  });

  it('leaves sub-views, creating, lists and other collections in Payload', () => {
    for (const path of [
      '/admin/collections/pages/42/versions',
      '/admin/collections/pages/42/versions/7',
      '/admin/collections/pages/42/api',
      '/admin/collections/pages/42/preview',
      '/admin/collections/pages/create',
      '/admin/collections/pages',
      '/admin/collections/authors/42',
      '/admin/collections/pages/0',
      '/admin/collections/pages/abc',
    ]) {
      expect(studioRedirect(at(path)), path).toBeNull();
    }
  });

  it('keeps navigations from Payload’s own page screens in Payload', () => {
    const page = at('/admin/collections/pages/43');
    for (const from of [
      'https://cms.example.com/admin/collections/pages/create',
      'https://cms.example.com/admin/collections/pages/42?form',
      'https://cms.example.com/admin/collections/pages/43',
      'https://cms.example.com/admin/collections/pages/42/versions',
    ]) {
      expect(studioRedirect(page, 'GET', from), from).toBeNull();
    }
  });

  it('still opens the studio from lists, the dashboard and other sites', () => {
    const page = at('/admin/collections/pages/43');
    for (const from of [
      'https://cms.example.com/admin/collections/pages',
      'https://cms.example.com/admin/collections/pages?page=2',
      'https://cms.example.com/admin',
      'https://cms.example.com/admin/studio/sites/a/pages/43',
      'https://elsewhere.example.com/admin/collections/pages/42?form',
      'not a url',
    ]) {
      expect(studioRedirect(page, 'GET', from), from).toBe('/admin/studio/pages/43');
    }
  });

  it('keeps a page just made in Payload’s create form in Payload', () => {
    expect(isPageCreate(at('/admin/collections/pages/create'))).toBe(true);
    expect(isPageCreate(at('/admin/collections/pages/42'))).toBe(false);
    expect(studioRedirect(at('/admin/collections/pages/43'), 'GET', null, true)).toBeNull();
  });

  it('only redirects reads', () => {
    expect(studioRedirect(at('/admin/collections/pages/42'), 'POST')).toBeNull();
    expect(studioRedirect(at('/admin/collections/pages/42'), 'HEAD')).toBe(
      '/admin/studio/pages/42',
    );
  });
});
