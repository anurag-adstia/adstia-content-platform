import type { ReactNode } from 'react';

/**
 * Site navigation in a neutral shape: built from the site's `site-settings` document by
 * lib/content/navigation.ts and rendered by the header and footer.
 */
export type NavImage = { url: string; alt?: string | null };

export type NavLink = { key: string; label: string; href: string };

export type NavColumn = { key: string; heading?: string | null; links: NavLink[] };

export type NavPromo = {
  title?: string | null;
  description?: string | null;
  image?: NavImage | null;
  ctaText?: string | null;
  ctaHref: string;
};

export type MegaMenu = { columns: NavColumn[]; promo?: NavPromo | null };

export type NavItem = { key: string; label: string; href: string; megaMenu?: MegaMenu | null };

export type SiteFooter = {
  logo?: NavImage | null;
  columns: NavColumn[];
  legal: NavLink[];
  /** Rendered rich text (server side). */
  disclaimer?: ReactNode;
};

export type SiteNavigation = {
  siteName: string;
  logo?: NavImage | null;
  mainMenu: NavItem[];
  footer: SiteFooter;
};
