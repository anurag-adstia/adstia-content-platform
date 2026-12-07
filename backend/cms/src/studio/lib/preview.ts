import { PREVIEW_PARAM } from '@adstia/sdk';
import type { Site } from '@adstia/types';

/**
 * The address the preview iframe loads: the page on its site, with the preview token
 * (docs/architecture/studio.md §4.1). `webUrl` (WEB_URL) replaces the site's primary domain in
 * local development and staging. The web app shows the token's page whatever the path, so the
 * path only makes the address readable; pages without one open at "/".
 */
export function previewUrl({
  webUrl,
  site,
  path,
  token,
}: {
  webUrl: string | undefined;
  site: Pick<Site, 'domains'> | null;
  path: string | null;
  token: string;
}): string | null {
  const domain = site?.domains?.[0]?.domain;
  const origin = webUrl ?? (domain ? `https://${domain}` : null);
  if (!origin) return null;
  // Set as the path of the site's address, never resolved against it: a path like
  // "//other.example" must not lead to another site.
  const url = new URL(origin);
  url.pathname = path && path.startsWith('/') ? path : '/';
  url.searchParams.set(PREVIEW_PARAM, token);
  return url.toString();
}

/** Ask for a new token this long before the current one expires (seconds). */
export const RENEW_BEFORE_SECONDS = 5 * 60;

export type PreviewResult =
  | { ok: true; url: string; origin: string; exp: number }
  | { ok: false; reason: 'signed-out' | 'not-found' | 'no-site' | 'not-configured' };
