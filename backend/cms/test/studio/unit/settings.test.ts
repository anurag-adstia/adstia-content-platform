import { describe, expect, it } from 'vitest';

import { domainsOf, mayOpenSettings, sectionOf, settingsHref } from '@/studio/lib/settings';

describe('Settings addresses', () => {
  it('names each section, General being Settings itself', () => {
    expect(settingsHref('ap')).toBe('/admin/studio/sites/ap/settings');
    expect(settingsHref('ap', 'members')).toBe('/admin/studio/sites/ap/settings/members');
    expect(sectionOf([])).toBe('general');
    expect(sectionOf(['site'])).toBe('site');
    expect(sectionOf(['redirects'])).toBe('redirects');
  });

  it('knows no other section, and no deeper address', () => {
    expect(sectionOf(['general'])).toBeNull();
    expect(sectionOf(['tokens'])).toBeNull();
    expect(sectionOf(['members', 'x'])).toBeNull();
  });
});

describe('Settings', () => {
  it('opens for site admins and super-admins only', () => {
    expect(mayOpenSettings('super-admin')).toBe(true);
    expect(mayOpenSettings('site-admin')).toBe(true);
    expect(mayOpenSettings('editor')).toBe(false);
    expect(mayOpenSettings('reviewer')).toBe(false);
  });

  it('reads domains one per line or comma', () => {
    expect(domainsOf('a.com\n www.a.com, b.com\n\n')).toEqual(['a.com', 'www.a.com', 'b.com']);
  });
});
