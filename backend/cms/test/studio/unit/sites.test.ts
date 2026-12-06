import type { Site } from '@adstia/types';
import { describe, expect, it } from 'vitest';

import {
  arrangeSites,
  favoritesOf,
  membersLabel,
  siteCards,
  timeAgo,
  toggleFavorite,
} from '@/studio/lib/sites';

const site = (id: number, name: string, updatedAt: string, extra: Partial<Site> = {}) =>
  ({
    id,
    name,
    slug: name.toLowerCase(),
    status: 'active',
    domains: [{ domain: `${name.toLowerCase()}.com` }],
    updatedAt,
    createdAt: updatedAt,
    ...extra,
  }) as Site;

const SITES = [
  site(1, 'Affordable', '2026-01-01T00:00:00.000Z'),
  site(2, 'Volt', '2026-03-01T00:00:00.000Z', { status: 'inactive' }),
  site(3, 'Appliance', '2026-02-01T00:00:00.000Z'),
];

describe('siteCards', () => {
  it('shows members only the sites they have a role on, with that role', () => {
    const cards = siteCards(
      {
        role: 'member',
        sites: [
          { site: 3, role: 'editor' },
          { site: { id: 1 } as Site, role: 'site-admin' },
        ],
      },
      SITES,
      new Map(),
    );
    expect(cards.map((card) => [card.id, card.role])).toEqual([
      [1, 'site-admin'],
      [3, 'editor'],
    ]);
  });

  it('shows super-admins every site', () => {
    expect(siteCards({ role: 'super-admin', sites: [] }, SITES, new Map())).toHaveLength(3);
  });

  it('uses the latest page change when it is newer than the site record', () => {
    const [card] = siteCards(
      { role: 'super-admin' },
      [SITES[0]!],
      new Map([[1, '2026-05-01T00:00:00.000Z']]),
    );
    expect(card!.updatedAt).toBe('2026-05-01T00:00:00.000Z');
    expect(card!.domain).toBe('affordable.com');
  });
});

describe('arrangeSites', () => {
  const cards = siteCards(
    { role: 'super-admin', studioFavorites: { sites: [1], pages: [] } },
    SITES,
    new Map(),
  );

  it('puts favourites first, then the most recently updated', () => {
    expect(arrangeSites(cards, '', 'updated').map((card) => card.id)).toEqual([1, 2, 3]);
    expect(arrangeSites(cards, '', 'name').map((card) => card.name)).toEqual([
      'Affordable',
      'Appliance',
      'Volt',
    ]);
  });

  it('searches names and domains', () => {
    expect(arrangeSites(cards, 'APPL', 'name').map((card) => card.id)).toEqual([3]);
    expect(arrangeSites(cards, 'volt.com', 'name').map((card) => card.id)).toEqual([2]);
  });
});

describe('favourites', () => {
  it('reads stored favourites defensively and toggles ids', () => {
    expect(favoritesOf({ studioFavorites: null })).toEqual({ sites: [], pages: [] });
    expect(favoritesOf({ studioFavorites: { sites: [1, 'x'], pages: 'no' } })).toEqual({
      sites: [1],
      pages: [],
    });
    const once = toggleFavorite({ sites: [1], pages: [] }, 'sites', 2);
    expect(once.sites).toEqual([1, 2]);
    expect(toggleFavorite(once, 'sites', 1).sites).toEqual([2]);
  });
});

describe('timeAgo', () => {
  const now = Date.parse('2026-12-06T12:00:00.000Z');
  it('says how long ago, in the largest unit', () => {
    expect(timeAgo('2026-12-06T11:59:30.000Z', now)).toBe('just now');
    expect(timeAgo('2026-12-06T11:00:00.000Z', now)).toBe('1 hour ago');
    expect(timeAgo('2026-12-03T12:00:00.000Z', now)).toBe('3 days ago');
    expect(timeAgo('2026-05-01T12:00:00.000Z', now)).toBe('7 months ago');
  });
});

describe('membersLabel', () => {
  it('counts members', () => {
    expect(membersLabel(1)).toBe('1 member');
    expect(membersLabel(0)).toBe('0 members');
    expect(membersLabel(4)).toBe('4 members');
  });
});
