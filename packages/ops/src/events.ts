import { CACHE_TAGS } from '@adstia/sdk';

/** What changed. Written by Payload hooks, read by the worker. */
export const OUTBOX_EVENT_TYPES = [
  'page.published',
  'page.unpublished',
  'page.deleted',
  'page.moved',
  'nav.changed',
  'media.changed',
  'redirects.changed',
  'site.changed',
] as const;

export type OutboxEventType = (typeof OUTBOX_EVENT_TYPES)[number];

export interface OutboxEvent {
  type: OutboxEventType;
  /** The site the change belongs to; null only for a site that no longer exists. */
  siteId: number | null;
  collection?: string;
  docId?: number | string;
  path?: string | null;
  oldPath?: string | null;
}

/**
 * Cache tags to clear for one event. A page change clears its whole site: pages embed other
 * pages (links, carrier cards, related articles, listings, sitemap), so a narrower tag would
 * leave stale copies behind. Sites are small enough that this is cheap.
 */
export function tagsForEvent(event: OutboxEvent): string[] {
  const site = event.siteId;
  switch (event.type) {
    case 'page.published':
    case 'page.unpublished':
    case 'page.deleted':
    case 'page.moved':
      return site === null ? [] : [CACHE_TAGS.site(site)];
    case 'nav.changed':
      return site === null ? [] : [CACHE_TAGS.nav(site)];
    case 'media.changed':
      // Images appear in pages and in the header and footer.
      return site === null ? [] : [CACHE_TAGS.site(site), CACHE_TAGS.nav(site)];
    case 'redirects.changed':
      return site === null ? [] : [CACHE_TAGS.redirects(site)];
    case 'site.changed':
      return site === null
        ? [CACHE_TAGS.sites]
        : [
            CACHE_TAGS.sites,
            CACHE_TAGS.site(site),
            CACHE_TAGS.nav(site),
            CACHE_TAGS.redirects(site),
          ];
    default:
      return [];
  }
}

/** The distinct tags for a batch of events, in a stable order. */
export const tagsForEvents = (events: OutboxEvent[]): string[] =>
  [...new Set(events.flatMap(tagsForEvent))].sort();
