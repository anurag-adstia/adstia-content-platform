import type { Site, User } from '@adstia/types';

/** The sites list (studio-admin.md §3): which sites a user sees, with their role on each. */

export type SiteRole = 'super-admin' | 'site-admin' | 'editor' | 'reviewer';

export const ROLE_LABELS: Record<SiteRole, string> = {
  'super-admin': 'Super-admin',
  'site-admin': 'Site admin',
  editor: 'Editor',
  reviewer: 'Reviewer',
};

export interface SiteCard {
  id: number;
  name: string;
  slug: string;
  domain: string | null;
  active: boolean;
  role: SiteRole;
  favorite: boolean;
  /** ISO time of the latest change to a page of the site, or of the site record. */
  updatedAt: string;
  /** Users with a role on the site (the sites list only). */
  members?: number;
}

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id?: unknown }).id : value;
  return typeof id === 'number' ? id : null;
};

/** Favourites as stored on the user: `{ sites: number[], pages: number[] }`. */
export interface Favorites {
  sites: number[];
  pages: number[];
}

export function favoritesOf(user: Pick<User, 'studioFavorites'>): Favorites {
  const raw = user.studioFavorites as Partial<Record<keyof Favorites, unknown>> | null | undefined;
  const ids = (list: unknown) =>
    Array.isArray(list) ? list.filter((id): id is number => Number.isSafeInteger(id)) : [];
  return { sites: ids(raw?.sites), pages: ids(raw?.pages) };
}

/** Favourites with `id` added to or removed from `list`. */
export function toggleFavorite(favorites: Favorites, list: keyof Favorites, id: number): Favorites {
  const current = favorites[list];
  return {
    ...favorites,
    [list]: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
  };
}

/**
 * The sites a user may open: every site for super-admins, else those they have a role on. The
 * CMS lets any signed-in user read site records, so this is where the list is narrowed.
 */
export function siteCards(
  user: Pick<User, 'role' | 'sites' | 'studioFavorites'>,
  sites: Site[],
  lastChange: ReadonlyMap<number, string>,
): SiteCard[] {
  const roles = new Map<number, SiteRole>();
  for (const entry of user.sites ?? []) {
    const id = idOf(entry.site);
    if (id !== null) roles.set(id, entry.role);
  }
  const favorites = new Set(favoritesOf(user).sites);
  return sites.flatMap((site) => {
    const role: SiteRole | undefined =
      user.role === 'super-admin' ? 'super-admin' : roles.get(site.id);
    if (!role) return [];
    const changed = lastChange.get(site.id);
    return [
      {
        id: site.id,
        name: site.name,
        slug: site.slug,
        domain: site.domains?.[0]?.domain ?? null,
        active: site.status === 'active',
        role,
        favorite: favorites.has(site.id),
        updatedAt: changed && changed > site.updatedAt ? changed : site.updatedAt,
      },
    ];
  });
}

export type SiteSort = 'updated' | 'name';

/** Search (name or domain), then favourites first, then by the chosen order. */
export function arrangeSites(cards: SiteCard[], search: string, sort: SiteSort): SiteCard[] {
  const query = search.trim().toLowerCase();
  const found = query
    ? cards.filter(
        (card) => card.name.toLowerCase().includes(query) || (card.domain ?? '').includes(query),
      )
    : cards;
  return [...found].sort((a, b) => {
    if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
    if (sort === 'name') return a.name.localeCompare(b.name);
    return b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name);
  });
}

/** "3 days ago", from two ISO/ms times (the server's clock, so nothing changes on hydration). */
export function timeAgo(iso: string, now: number): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [60 * 60 * 24 * 365, 'year'],
    [60 * 60 * 24 * 30, 'month'],
    [60 * 60 * 24, 'day'],
    [60 * 60, 'hour'],
    [60, 'minute'],
  ];
  for (const [size, name] of units) {
    const count = Math.floor(seconds / size);
    if (count >= 1) return `${count} ${name}${count > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

/** "1 member", "4 members". */
export const membersLabel = (count: number) => `${count} ${count === 1 ? 'member' : 'members'}`;
