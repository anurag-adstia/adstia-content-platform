import 'server-only';

import { CACHE_TAGS, createCmsClient, type CmsClient } from '@adstia/sdk';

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

/** Cache tags, shared with the worker that revalidates them. */
export { CACHE_TAGS };
