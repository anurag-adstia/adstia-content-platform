/**
 * Every site, from the shared cache (src/lib/sharedCache.ts): read on every studio page and by
 * each site membership check, changed rarely. Sites hold nothing secret (name, slug, status,
 * domains). The Sites hooks drop the entry on every change.
 */
import type { Site } from '@adstia/types';
import type { Payload } from 'payload';

import { cached, dropCached } from './sharedCache';

const KEY = 'sites:v1';
const TTL_SECONDS = 60;

/** All sites by name, access not applied: callers keep to the ones the user may see. */
export const allSites = (payload: Payload): Promise<Site[]> =>
  cached(KEY, TTL_SECONDS, async () => {
    const { docs } = await payload.find({
      collection: 'sites',
      depth: 0,
      limit: 500,
      sort: 'name',
      overrideAccess: true,
    });
    return docs as Site[];
  });

/** For the Sites collection's afterChange/afterDelete hooks. */
export const dropSiteList = async (): Promise<void> => dropCached(KEY);
