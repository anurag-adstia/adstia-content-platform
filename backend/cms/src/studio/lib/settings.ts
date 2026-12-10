/**
 * Settings (studio-editor-in-content.md §8): a site's record, members, redirects and settings
 * document. Client-safe: types and pure helpers only.
 */

import type { SiteRole } from '@/studio/lib/sites';

export const SETTINGS_SECTIONS = ['general', 'site', 'members', 'redirects', 'ai'] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SECTION_LABELS: Record<SettingsSection, string> = {
  general: 'General',
  site: 'Navigation & tracking',
  members: 'Members',
  redirects: 'Redirects',
  ai: 'AI knowledge',
};

/** The address of a section; General is Settings itself. */
export const settingsHref = (siteSlug: string, section: SettingsSection = 'general') =>
  `/admin/studio/sites/${siteSlug}/settings${section === 'general' ? '' : `/${section}`}`;

/** The section an address names (after …/settings), or null for an unknown one. Pure. */
export function sectionOf(segments: string[]): SettingsSection | null {
  if (segments.length === 0) return 'general';
  if (segments.length > 1) return null;
  const [name] = segments;
  return name !== 'general' && SETTINGS_SECTIONS.includes(name as SettingsSection)
    ? (name as SettingsSection)
    : null;
}

/** Settings are for site admins and super-admins (studio-admin.md §2). */
export const mayOpenSettings = (role: SiteRole) => role === 'super-admin' || role === 'site-admin';

export interface SiteRecord {
  id: number;
  name: string;
  slug: string;
  status: 'active' | 'inactive';
  domains: string[];
}

export interface Member {
  id: number;
  name: string | null;
  email: string;
  role: SiteRole;
}

export interface RedirectRow {
  id: number;
  from: string;
  to: string;
  type: string;
  source: string | null;
}

/** "a.com, www.a.com" → ["a.com", "www.a.com"]: one per line or comma, blanks dropped. Pure. */
export const domainsOf = (text: string) =>
  text
    .split(/[\s,]+/)
    .map((domain) => domain.trim())
    .filter(Boolean);
