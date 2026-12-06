import type { ActivityEntry } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { activityLine, utcDateTime } from '@/studio/lib/activity';

const entry = (over: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: 1,
  user: 3,
  userName: 'Nikhil Rajpal',
  action: 'published',
  docCollection: 'pages',
  docId: 42,
  docName: 'Car Insurance',
  docPath: '/car-insurance',
  updatedAt: '2026-12-06T14:25:00.000Z',
  ...over,
});

describe('activityLine', () => {
  it('describes a page change and opens the page', () => {
    expect(activityLine(entry(), 'ap')).toMatchObject({
      who: 'Nikhil Rajpal',
      did: 'published',
      target: 'Car Insurance',
      path: '/car-insurance',
      href: '/admin/studio/sites/ap/content/~/42',
    });
    expect(activityLine(entry({ action: 'updated' }), 'ap').did).toBe('edited');
  });

  it('does not link deleted documents or folders', () => {
    expect(activityLine(entry({ action: 'deleted' }), 'ap').href).toBeNull();
    const folder = activityLine(entry({ docCollection: 'folders', action: 'created' }), 'ap');
    expect(folder).toMatchObject({ did: 'created the folder', href: null });
    expect(activityLine(entry({ docCollection: 'authors' }), 'ap').did).toBe(
      'published the author',
    );
  });

  it('opens authors in the Authors folder', () => {
    const line = activityLine(entry({ docCollection: 'authors', docPath: '/authors/jo' }), 'ap');
    expect(line.href).toBe('/admin/studio/sites/ap/content/authors/~/42');
    const deleted = activityLine(entry({ docCollection: 'authors', action: 'deleted' }), 'ap');
    expect(deleted.href).toBeNull();
  });

  it('names the system, and falls back to the id', () => {
    const line = activityLine(entry({ user: null, userName: null, docName: null }), 'ap');
    expect(line).toMatchObject({ who: 'System', target: '#42' });
  });
});

describe('utcDateTime', () => {
  it('formats in UTC and says so', () => {
    expect(utcDateTime('2026-12-06T14:25:00.000Z')).toBe('6 Dec 2026, 14:25 UTC');
  });
});
