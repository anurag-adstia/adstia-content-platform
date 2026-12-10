import { sql } from '@payloadcms/db-postgres';
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, PayloadRequest } from 'payload';

import { idOf } from '../access/roles';
import { drizzleFor } from '../lib/db';
import { activityDisabled, liveChangeOf, type LiveTransition } from './outbox';

/**
 * Activity log writers (studio-admin.md §7, §11): one entry per change to pages, authors and
 * folders, written with SQL in the change's transaction, so an entry exists only if the change
 * committed. Autosave does not write an entry per keystroke: an "updated" change by the same
 * user within MERGE_MINUTES of the document's latest entry (also "updated") moves that entry on.
 *
 * Set `req.context.disableActivity` to skip entries (the legacy importer does).
 */

export const ACTIVITY_ACTIONS = [
  'created',
  'updated',
  'published',
  'unpublished',
  'moved',
  'deleted',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export const ACTIVITY_COLLECTIONS = ['pages', 'authors', 'folders'] as const;
export type ActivityCollection = (typeof ACTIVITY_COLLECTIONS)[number];

export const MERGE_MINUTES = 10;

type Id = number | string;
type Doc = Record<string, unknown>;

/**
 * The action an update records. Pure, so it is unit tested on its own.
 * - Documents with drafts: from what happened to the live row (`transition`). A draft's own
 *   path is not a move: the live page has not moved, and typing a slug autosaves.
 * - Folders (no drafts): a changed path is a move.
 */
export function updateAction(
  input:
    | { drafts: true; transition: LiveTransition; livePath: string | null }
    | { drafts: false; pathBefore: unknown; pathAfter: unknown },
): ActivityAction {
  if (!input.drafts) return input.pathBefore !== input.pathAfter ? 'moved' : 'updated';
  const { transition, livePath } = input;
  if (transition.kind === 'unpublished') return 'unpublished';
  if (transition.kind === 'published') {
    return transition.oldPath && transition.oldPath !== livePath ? 'moved' : 'published';
  }
  return 'updated';
}

interface Entry {
  siteId: number | null;
  collection: ActivityCollection;
  docId: Id;
  docName: string | null;
  docPath: string | null;
  action: ActivityAction;
}

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

/** The signed-in user who made the change, or null (system, scheduled jobs). */
function actorOf(req: PayloadRequest): { id: number; name: string } | null {
  const user = req.user as { collection?: string; id?: unknown; name?: unknown; email?: unknown };
  if (!user || user.collection !== 'users' || typeof user.id !== 'number') return null;
  return { id: user.id, name: text(user.name) ?? text(user.email) ?? `User ${user.id}` };
}

/** Writes one entry, or moves the document's latest entry on (see the module comment). */
export async function recordActivity(req: PayloadRequest, entry: Entry): Promise<void> {
  if (activityDisabled(req)) return;
  const actor = actorOf(req);
  const db = await drizzleFor(req);
  const docId = Number(entry.docId);

  if (entry.action === 'updated' && actor) {
    const merged = await db.execute(sql`
      update "payload"."activity"
         set updated_at = now(), doc_name = ${entry.docName}, doc_path = ${entry.docPath},
             user_name = ${actor.name}
       where id = (
               select id from "payload"."activity"
                where doc_collection = ${entry.collection} and doc_id = ${docId}
                order by updated_at desc, id desc
                limit 1
             )
         and action = 'updated'
         and user_id = ${actor.id}
         and updated_at > now() - make_interval(mins => ${MERGE_MINUTES})
      returning id`);
    if (merged.rows.length > 0) return;
  }

  await db.execute(sql`
    insert into "payload"."activity"
      (site_id, user_id, user_name, action, doc_collection, doc_id, doc_name, doc_path)
    values (${entry.siteId}, ${actor?.id ?? null}, ${actor?.name ?? null}, ${entry.action},
            ${entry.collection}, ${docId}, ${entry.docName}, ${entry.docPath})`);
}

const siteIdOf = (doc: Doc) => {
  const id = idOf(doc.site);
  return id === null ? null : Number(id);
};

const describe = (collection: ActivityCollection, doc: Doc) => ({
  siteId: siteIdOf(doc),
  collection,
  docId: doc.id as Id,
  docName: text(doc.name),
  docPath: text(doc.path),
});

/** afterChange + afterDelete for one collection. */
export function activityHooks(collection: ActivityCollection): {
  afterChange: CollectionAfterChangeHook;
  afterDelete: CollectionAfterDeleteHook;
} {
  return {
    afterChange: async ({ doc, previousDoc, operation, req }) => {
      if (activityDisabled(req)) return doc;
      let action: ActivityAction = 'created';
      if (operation === 'update') {
        if (collection === 'folders') {
          action = updateAction({
            drafts: false,
            pathBefore: previousDoc?.path ?? null,
            pathAfter: doc.path ?? null,
          });
        } else {
          const { after, transition } = await liveChangeOf(req, collection, doc.id);
          action = updateAction({ drafts: true, transition, livePath: after?.path ?? null });
        }
      }
      await recordActivity(req, { ...describe(collection, doc), action });
      return doc;
    },
    afterDelete: async ({ doc, req }) => {
      await recordActivity(req, { ...describe(collection, doc), action: 'deleted' });
      return doc;
    },
  };
}
