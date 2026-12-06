import 'server-only';

import { createCmsClient, type CmsClient } from '@adstia/sdk';

import { getEnv } from '@/env';

let client: CmsClient | undefined;

/** The CMS REST client (published content only, no credentials). */
export const getCms = (): CmsClient => {
  client ??= createCmsClient({ baseUrl: getEnv().CMS_URL });
  return client;
};

/** Cache settings for published reads: tagged for revalidation, with a time-based fallback. */
export const cacheFor = (...tags: string[]) => ({
  tags,
  revalidate: getEnv().CMS_CACHE_SECONDS,
});

/** Cache tags (design §5: site, page, nav). The revalidate endpoint (phase 3) clears them. */
export const CACHE_TAGS = {
  sites: 'sites',
  site: (siteId: number) => `site:${siteId}`,
  nav: (siteId: number) => `nav:${siteId}`,
  redirects: (siteId: number) => `redirects:${siteId}`,
};
