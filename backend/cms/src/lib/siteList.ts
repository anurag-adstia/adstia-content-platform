/**
 * Every site, from the shared cache (src/lib/sharedCache.ts): read on every studio page and by
 * each site membership check, changed rarely. Sites hold nothing secret (name, slug, status,
 * domains). The Sites hooks drop the entry on every change.
 */
import type { Site } from '@adstia/types';
import type { Payload, PayloadRequest } from 'payload';

import { cached, dropCached } from './sharedCache';

const KEY = 'sites:v1';
const TTL_SECONDS = 60;

/** All sites by name, access not applied: callers keep to the ones the user may see. */
export const allSites = (payload: Payload): Promise<Site[]> =>
  cached(KEY, TTL_SECONDS, async () => {
    const { docs } = await payload.find({
      collection: 'sites',
      depth: 0,
      pagination: false,
      sort: 'name',
      overrideAccess: true,
    });
    return docs as Site[];
  });

type Session = { resolve?: () => Promise<unknown> };

/**
 * For the Sites collection's afterChange/afterDelete hooks. The entry is dropped now and again
 * once the change is committed: a read in between would otherwise put the old list back.
 */
export async function dropSiteList({ req }: { req?: PayloadRequest } = {}): Promise<void> {
  await dropCached(KEY);
  try {
    const id = await req?.transactionID;
    const sessions = (req?.payload.db as unknown as { sessions?: Record<string, Session> })
      ?.sessions;
    const session = id === undefined ? undefined : sessions?.[String(id)];
    const commit = session?.resolve;
    if (!session || typeof commit !== 'function') return;
    session.resolve = () => commit().finally(() => dropCached(KEY));
  } catch {
    // The drop above and the TTL still hold.
  }
}
