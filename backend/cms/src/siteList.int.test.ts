/**
 * The shared site list (src/lib/siteList.ts) with a real Redis: a change shows at once, even when
 * another request read the list while the change was not yet committed. Runs when
 * TEST_REDIS_URL names a Redis (e.g. redis://127.0.0.1:6380); skipped otherwise.
 */
import type { Payload, PayloadRequest } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type * as SiteList from './lib/siteList';
import { testPayload } from '../test/helpers';

const REDIS = process.env.TEST_REDIS_URL;

describe.skipIf(!REDIS)('shared site list (Redis)', () => {
  let payload: Payload;
  let siteList: typeof SiteList;
  const slugs = (sites: { slug: string }[]) => sites.map((site) => site.slug);
  const made: number[] = [];

  beforeAll(async () => {
    process.env.REDIS_URL = REDIS;
    payload = await testPayload();
    siteList = await import('./lib/siteList');
    await siteList.dropSiteList();
  });

  afterAll(async () => {
    for (const id of made) {
      await payload.delete({ collection: 'sites', id, overrideAccess: true }).catch(() => {});
    }
    await siteList.dropSiteList();
    delete process.env.REDIS_URL;
  });

  it('shows a new, renamed and deleted site at once', async () => {
    await siteList.allSites(payload); // cached
    const site = await payload.create({
      collection: 'sites',
      data: { name: 'Cache one', slug: 'cache-one', status: 'active', domains: [] },
      overrideAccess: true,
    });
    made.push(site.id);
    expect(slugs(await siteList.allSites(payload))).toContain('cache-one');

    await payload.update({
      collection: 'sites',
      id: site.id,
      data: { name: 'Cache one renamed' },
      overrideAccess: true,
    });
    const renamed = (await siteList.allSites(payload)).find((one) => one.id === site.id);
    expect(renamed?.name).toBe('Cache one renamed');

    await payload.delete({ collection: 'sites', id: site.id, overrideAccess: true });
    expect(slugs(await siteList.allSites(payload))).not.toContain('cache-one');
  });

  it('drops a list read while the change was not yet committed', async () => {
    const transactionID = await payload.db.beginTransaction();
    const req = { payload, transactionID } as unknown as PayloadRequest;
    const site = await payload.create({
      collection: 'sites',
      data: { name: 'Cache two', slug: 'cache-two', status: 'active', domains: [] },
      overrideAccess: true,
      req,
    });
    made.push(site.id);
    // Another request, outside the transaction, caches the list without the new site.
    expect(slugs(await siteList.allSites(payload))).not.toContain('cache-two');
    await payload.db.commitTransaction(transactionID!);
    expect(slugs(await siteList.allSites(payload))).toContain('cache-two');
  });
});
