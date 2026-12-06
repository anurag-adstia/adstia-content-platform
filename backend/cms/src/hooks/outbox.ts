import { OUTBOX_TABLE, type OutboxEvent, type OutboxEventType } from '@adstia/ops';
import { sql } from '@payloadcms/db-postgres';
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from 'payload';

import { idOf } from '../access/roles';
import { drizzleFor } from '../lib/db';

/**
 * Transactional outbox writers (design D7, §8.1). Every hook here inserts its event with the
 * request's open transaction, so an event exists only if the content change committed. The
 * worker (backend/api) delivers events as cache revalidations.
 *
 * Set `req.context.disableOutbox` to skip events, e.g. in a bulk import that revalidates once.
 */

type Id = number | string;

const outboxDisabled = (req: PayloadRequest) => Boolean(req.context?.disableOutbox);

/** Inserts one event in the request's transaction. */
export async function enqueue(req: PayloadRequest, event: OutboxEvent): Promise<void> {
  if (outboxDisabled(req)) return;
  const { type, siteId, ...payload } = event;
  const db = await drizzleFor(req);
  await db.execute(
    sql`insert into ${sql.raw(OUTBOX_TABLE)} (type, site_id, payload) values (${type}, ${siteId}, ${JSON.stringify(payload)}::jsonb)`,
  );
}

const siteIdOf = (value: unknown): number | null => {
  const id = idOf(value);
  return id === null ? null : Number(id);
};

// ------------------------------------------------------------------------------------------
// Documents with drafts: compare the live row before and after the change
// ------------------------------------------------------------------------------------------

/**
 * The live (main table) row of a drafts-enabled document. Saving a draft writes only a version
 * and leaves this row untouched; publishing and unpublishing update it. Comparing the row before
 * and after a change therefore tells publish, unpublish, move and draft-only saves apart.
 */
type LiveRow = { status: string | null; path: string | null; updatedAt: string | null };

const TABLES = {
  pages: { table: '"payload"."pages"', hasPath: true },
  authors: { table: '"payload"."authors"', hasPath: true },
  'site-settings': { table: '"payload"."site_settings"', hasPath: false },
} as const;

type TrackedCollection = keyof typeof TABLES;

async function readLiveRow(
  req: PayloadRequest,
  collection: TrackedCollection,
  id: Id,
): Promise<LiveRow | null> {
  const { table, hasPath } = TABLES[collection];
  const db = await drizzleFor(req);
  const result = await db.execute<{
    status: string | null;
    path: string | null;
    updated_at: unknown;
  }>(
    sql`select _status as status, ${sql.raw(hasPath ? 'path' : 'null')} as path, updated_at from ${sql.raw(table)} where id = ${id}`,
  );
  const row = result.rows[0];
  if (!row) return null;
  const updatedAt =
    row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at ?? '');
  return { status: row.status, path: row.path, updatedAt };
}

const snapshotKey = (collection: string, id: Id) => `outbox:live:${collection}:${id}`;

/** beforeChange: remembers the live row as it was. */
export const snapshotLiveRow =
  (collection: TrackedCollection): CollectionBeforeChangeHook =>
  async ({ data, operation, originalDoc, req }) => {
    if (operation === 'update' && originalDoc?.id !== undefined && !outboxDisabled(req)) {
      req.context[snapshotKey(collection, originalDoc.id)] = await readLiveRow(
        req,
        collection,
        originalDoc.id,
      );
    }
    return data;
  };

export type LiveTransition =
  | { kind: 'none' }
  | { kind: 'published'; oldPath: string | null }
  | { kind: 'unpublished'; oldPath: string | null };

/** What a change did to the live document. Pure, so it is unit tested on its own. */
export function liveTransition(before: LiveRow | null, after: LiveRow | null): LiveTransition {
  if (!after) return { kind: 'none' };
  // Draft-only save: the live row was not written.
  if (before && before.updatedAt === after.updatedAt && before.status === after.status) {
    return { kind: 'none' };
  }
  const wasLive = before?.status === 'published';
  const isLive = after.status === 'published';
  if (isLive) return { kind: 'published', oldPath: wasLive ? before.path : null };
  if (wasLive) return { kind: 'unpublished', oldPath: before.path };
  return { kind: 'none' };
}

/** afterChange for pages and authors: page.published / page.moved / page.unpublished. */
export const pageChangeEvents =
  (collection: 'pages' | 'authors'): CollectionAfterChangeHook =>
  async ({ doc, req }) => {
    if (outboxDisabled(req)) return doc;
    const before =
      (req.context[snapshotKey(collection, doc.id)] as LiveRow | null | undefined) ?? null;
    delete req.context[snapshotKey(collection, doc.id)];
    const after = await readLiveRow(req, collection, doc.id);
    const transition = liveTransition(before, after);
    if (transition.kind === 'none') return doc;

    const base = {
      siteId: siteIdOf(doc.site),
      collection,
      docId: doc.id as Id,
      path: after?.path ?? null,
    };
    let type: OutboxEventType =
      transition.kind === 'unpublished' ? 'page.unpublished' : 'page.published';
    if (
      transition.kind === 'published' &&
      transition.oldPath &&
      transition.oldPath !== after?.path
    ) {
      type = 'page.moved';
    }
    await enqueue(req, { type, ...base, oldPath: transition.oldPath });
    return doc;
  };

/** beforeDelete for pages and authors: deleting a live document takes it off the site. */
export const pageDeleteEvent =
  (collection: 'pages' | 'authors'): CollectionBeforeDeleteHook =>
  async ({ id, req }) => {
    if (outboxDisabled(req)) return;
    const row = await readLiveRow(req, collection, id);
    if (row?.status !== 'published') return;
    const { docs } = await req.payload.find({
      collection,
      where: { id: { equals: id } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
    });
    await enqueue(req, {
      type: 'page.deleted',
      siteId: siteIdOf(docs[0]?.site),
      collection,
      docId: id,
      path: row.path,
    });
  };

/** afterChange for site settings: a published change refreshes navigation everywhere. */
export const siteSettingsChangeEvent: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (outboxDisabled(req)) return doc;
  const key = snapshotKey('site-settings', doc.id);
  const before = (req.context[key] as LiveRow | null | undefined) ?? null;
  delete req.context[key];
  const after = await readLiveRow(req, 'site-settings', doc.id);
  if (liveTransition(before, after).kind !== 'none') {
    await enqueue(req, { type: 'nav.changed', siteId: siteIdOf(doc.site), docId: doc.id });
  }
  return doc;
};

// ------------------------------------------------------------------------------------------
// Documents without drafts: every change is live
// ------------------------------------------------------------------------------------------

/** afterChange + afterDelete emitting one event type, for collections without drafts. */
export function liveEvents(
  type: OutboxEventType,
  siteOf: (doc: Record<string, unknown>) => number | null,
  { onCreate = true }: { onCreate?: boolean } = {},
): { afterChange: CollectionAfterChangeHook; afterDelete: CollectionAfterDeleteHook } {
  return {
    afterChange: async ({ doc, operation, req }) => {
      if (operation === 'create' && !onCreate) return doc;
      await enqueue(req, { type, siteId: siteOf(doc), docId: doc.id });
      return doc;
    },
    afterDelete: async ({ doc, req }) => {
      await enqueue(req, { type, siteId: siteOf(doc), docId: doc.id });
      return doc;
    },
  };
}

export const siteOfField = (doc: Record<string, unknown>) => siteIdOf(doc.site);
export const siteOfSelf = (doc: Record<string, unknown>) => siteIdOf(doc.id);
