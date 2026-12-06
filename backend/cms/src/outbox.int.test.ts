import { sql } from '@payloadcms/db-postgres';
import type { PostgresAdapter } from '@payloadcms/db-postgres';
import type { Payload } from 'payload';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { makeSite, testPayload } from '../test/helpers';

/** The transactional outbox (design §8.1): which content changes produce which events. */

let payload: Payload;
let site: number;
const asSuper = { overrideAccess: true } as const;

type Event = { type: string; path: string | null; oldPath: string | null };

const db = () => (payload.db as unknown as PostgresAdapter).drizzle;

async function takeEvents(): Promise<Event[]> {
  const result = await db().execute<{ type: string; payload: Record<string, unknown> }>(
    sql`delete from "ops"."outbox" where site_id = ${site} returning type, payload`,
  );
  return result.rows
    .map((row) => ({
      type: row.type,
      path: (row.payload.path as string | null) ?? null,
      oldPath: (row.payload.oldPath as string | null) ?? null,
    }))
    .sort((a, b) => a.type.localeCompare(b.type));
}

const types = (events: Event[]) => events.map((event) => event.type);

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'outbox-site')).id;
});

beforeEach(async () => {
  await takeEvents();
});

describe('page events', () => {
  it('emits nothing for drafts and draft-only saves of a live page', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { name: 'Draft', template: 'insurance', site, _status: 'draft' },
      draft: true,
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([]);

    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'published' },
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([{ type: 'page.published', path: '/draft', oldPath: null }]);

    // Autosave / "save draft" on a live page writes a version only.
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { name: 'Draft edited' },
      draft: true,
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([]);
  });

  it('reports a move with the old path, plus the redirect it created', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { name: 'Mover', template: 'insurance', site, _status: 'published' },
      ...asSuper,
    });
    await takeEvents();
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: 'moved', _status: 'published' },
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([
      { type: 'page.moved', path: '/moved', oldPath: '/mover' },
      { type: 'redirects.changed', path: null, oldPath: null },
    ]);
  });

  it('reports unpublishing and deleting a live page', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { name: 'Gone', template: 'insurance', site, _status: 'published' },
      ...asSuper,
    });
    await takeEvents();

    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'draft' },
      ...asSuper,
    });
    expect(types(await takeEvents())).toEqual(['page.unpublished']);

    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'published' },
      ...asSuper,
    });
    await takeEvents();
    await payload.delete({ collection: 'pages', id: page.id, ...asSuper });
    expect(await takeEvents()).toEqual([{ type: 'page.deleted', path: '/gone', oldPath: null }]);
  });

  it('writes no event when the change fails (same transaction)', async () => {
    const taken = await payload.create({
      collection: 'pages',
      data: { name: 'Taken', template: 'insurance', site, _status: 'published' },
      ...asSuper,
    });
    await takeEvents();
    await expect(
      payload.create({
        collection: 'pages',
        data: { name: 'Taken', template: 'insurance', site, _status: 'published' },
        ...asSuper,
      }),
    ).rejects.toThrow();
    expect(await takeEvents()).toEqual([]);
    expect(taken.path).toBe('/taken');
  });

  it('reports a folder rename that moves live pages', async () => {
    const folder = await payload.create({
      collection: 'folders',
      data: { name: 'Guides', site },
      ...asSuper,
    });
    await payload.create({
      collection: 'pages',
      data: {
        name: 'Inside',
        template: 'insurance',
        site,
        folder: folder.id,
        _status: 'published',
      },
      ...asSuper,
    });
    await takeEvents();
    await payload.update({
      collection: 'folders',
      id: folder.id,
      data: { slug: 'how-to' },
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([
      { type: 'page.moved', path: '/how-to', oldPath: '/guides' },
      { type: 'redirects.changed', path: null, oldPath: null },
    ]);
  });
});

describe('site events', () => {
  it('refreshes navigation when site settings are published', async () => {
    const settings = await payload.create({
      collection: 'site-settings',
      data: { site, _status: 'published' },
      ...asSuper,
    });
    expect(types(await takeEvents())).toEqual(['nav.changed']);

    await payload.update({
      collection: 'site-settings',
      id: settings.id,
      data: { organization: { name: 'Draft name' } },
      draft: true,
      ...asSuper,
    });
    expect(await takeEvents()).toEqual([]);
  });

  it('refreshes host lookups when the site changes', async () => {
    await payload.update({ collection: 'sites', id: site, data: { name: 'Renamed' }, ...asSuper });
    expect(types(await takeEvents())).toEqual(['site.changed']);
  });
});

describe('scheduled publish', () => {
  it('publishes a due draft through the normal hooks, so the outbox fires', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { name: 'Scheduled', template: 'insurance', site, _status: 'draft' },
      draft: true,
      ...asSuper,
    });
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'pages', value: page.id } },
      waitUntil: new Date(Date.now() - 1000),
    });
    await payload.jobs.run();

    const live = await payload.findByID({ collection: 'pages', id: page.id, ...asSuper });
    expect(live._status).toBe('published');
    expect(await takeEvents()).toEqual([
      { type: 'page.published', path: '/scheduled', oldPath: null },
    ]);
  });
});
