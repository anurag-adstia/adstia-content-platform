import 'server-only';

import { createLocalReq, docAccessOperation, type Payload, type Where } from 'payload';

import { nounOf, type DocRef } from '@/studio/lib/docRef';
import type { Editor } from '@/studio/lib/local';

/**
 * Milestone 6 (studio.md §5): page locks, history and scheduled publishing, each with Payload's
 * own mechanism, so the studio and Payload's form see the same locks, versions and schedules.
 */

// ---------------------------------------------------------------------------------------------
// Locks: Payload's lock records (payload-locked-documents). Payload refuses a save
// (`overrideLock: false`) while another user holds a lock touched within the collection's lock
// duration, and deletes the page's locks when a save goes through, so the studio takes its lock
// again after every save. Lock records are written by the server, after the page was read with
// the editor's own access.

const LOCKS = 'payload-locked-documents';

const onDoc = ({ collection, id }: DocRef): Where => ({
  and: [{ 'document.relationTo': { equals: collection } }, { 'document.value': { equals: id } }],
});

/** How long a lock lasts after its last touch (Payload's `lockDocuments.duration`, 300 s). */
export function lockSeconds(payload: Payload, collection: DocRef['collection'] = 'pages'): number {
  const setting = payload.collections[collection]?.config.lockDocuments;
  return typeof setting === 'object' && setting ? setting.duration : 300;
}

/** Who else is editing the page: the holder of a lock that has not run out, if not `user`. */
export interface LockHolder {
  name: string;
  since: string;
}

export type LockResult = { ok: true } | { ok: false; by: LockHolder };

async function otherHolder(
  payload: Payload,
  user: Editor,
  ref: DocRef,
  now = Date.now(),
): Promise<LockHolder | null> {
  const { docs } = await payload.find({
    collection: LOCKS,
    where: onDoc(ref),
    sort: '-updatedAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  const lock = docs[0] as
    { updatedAt: string; createdAt: string; user?: { value?: unknown } | null } | undefined;
  if (!lock) return null;
  if (now - new Date(lock.updatedAt).getTime() > lockSeconds(payload, ref.collection) * 1000) {
    return null;
  }
  const holder = lock.user?.value;
  const holderId = typeof holder === 'object' && holder ? (holder as { id?: unknown }).id : holder;
  if (holderId === user.id) return null;
  const record = (typeof holder === 'object' && holder ? holder : {}) as {
    name?: unknown;
    email?: unknown;
  };
  const name =
    (typeof record.name === 'string' && record.name) ||
    (typeof record.email === 'string' && record.email) ||
    'Another user';
  return { name, since: lock.createdAt };
}

/** Whether `user` holds the document's lock now (has it open in the editor). */
export async function holdsLock(payload: Payload, user: Editor, ref: DocRef): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: LOCKS,
    where: { and: [onDoc(ref), { 'user.value': { equals: user.id } }] },
    overrideAccess: true,
  });
  return totalDocs > 0;
}

/** Makes `user` the page's lock holder, replacing any lock (Take over does exactly this). */
export async function takeLock(payload: Payload, user: Editor, ref: DocRef) {
  await payload.delete({ collection: LOCKS, where: onDoc(ref), overrideAccess: true });
  await payload.create({
    collection: LOCKS,
    data: {
      document: { relationTo: ref.collection, value: ref.id },
      globalSlug: null,
      user: { relationTo: 'users', value: user.id as number },
    } as never,
    overrideAccess: true,
  });
}

/**
 * After the editor's save: Payload removed the document's locks when the save started, so the
 * lock is made the editor's again (one count, one create). If a lock exists, someone took the
 * page over while the save ran: theirs stays, and the editor's next save is refused (423).
 */
export async function relock(payload: Payload, user: Editor, ref: DocRef) {
  const { totalDocs } = await payload.count({
    collection: LOCKS,
    where: onDoc(ref),
    overrideAccess: true,
  });
  if (totalDocs > 0) return;
  await payload.create({
    collection: LOCKS,
    data: {
      document: { relationTo: ref.collection, value: ref.id },
      globalSlug: null,
      user: { relationTo: 'users', value: user.id as number },
    } as never,
    overrideAccess: true,
  });
}

/** Opening the page: the lock, unless someone else holds it (then nothing changes). */
export async function openLock(payload: Payload, user: Editor, ref: DocRef): Promise<LockResult> {
  const by = await otherHolder(payload, user, ref);
  if (by) return { ok: false, by };
  await takeLock(payload, user, ref);
  return { ok: true };
}

/** Whether someone else holds the page's lock now (nothing is written). */
export async function checkLock(payload: Payload, user: Editor, ref: DocRef): Promise<LockResult> {
  const by = await otherHolder(payload, user, ref);
  return by ? { ok: false, by } : { ok: true };
}

/** Leaving the page: the editor's own lock goes (another's stays). */
export async function releaseLock(payload: Payload, user: Editor, ref: DocRef) {
  await payload.delete({
    collection: LOCKS,
    where: { and: [onDoc(ref), { 'user.value': { equals: user.id } }] },
    overrideAccess: true,
  });
}

// ---------------------------------------------------------------------------------------------
// History: the page's Payload versions, newest first.

export interface VersionRow {
  id: number;
  at: string;
  status: 'published' | 'draft';
  autosave: boolean;
  /** The newest version: what the editor is looking at. */
  latest: boolean;
  name: string | null;
}

export async function listVersions(
  payload: Payload,
  user: Editor,
  ref: DocRef,
  limit = 50,
): Promise<VersionRow[]> {
  const { docs } = await payload.findVersions({
    collection: ref.collection,
    where: { parent: { equals: ref.id } },
    sort: '-updatedAt',
    limit,
    depth: 0,
    select: {
      autosave: true,
      latest: true,
      updatedAt: true,
      version: { _status: true, name: true },
    },
    user,
    overrideAccess: false,
  });
  return docs.map((doc) => {
    const version = (doc.version ?? {}) as { _status?: unknown; name?: unknown };
    return {
      id: Number(doc.id),
      at: String(doc.updatedAt),
      status: version._status === 'published' ? 'published' : 'draft',
      autosave: Boolean((doc as { autosave?: unknown }).autosave),
      latest: Boolean((doc as { latest?: unknown }).latest),
      name: typeof version.name === 'string' ? version.name : null,
    };
  });
}

/** A version's saved fields (`keys` only), if it belongs to the page and the editor may read it. */
export async function versionData(
  payload: Payload,
  user: Editor,
  ref: DocRef,
  versionId: number,
  keys: Iterable<string>,
): Promise<Record<string, unknown> | null> {
  const found = await payload
    .findVersionByID({
      collection: ref.collection,
      id: String(versionId),
      depth: 0,
      user,
      overrideAccess: false,
    })
    .catch(() => null);
  if (!found || Number(found.parent) !== ref.id) return null;
  const version = found.version as unknown as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  for (const key of keys) if (key in version) data[key] = version[key];
  return data;
}

// ---------------------------------------------------------------------------------------------
// Scheduled publishing: Payload's schedulePublish jobs (the pages collection enables them), run
// as the editor who scheduled them, with the same permission check as Payload's own admin: the
// editor must be allowed to publish the page.

export interface Scheduled {
  id: number;
  type: 'publish' | 'unpublish';
  at: string;
  /** Set when it ran and failed (the page was not valid then): why. */
  failed?: string;
}

/** How long a failed scheduled change stays listed (until dismissed). */
const FAILED_SHOWN_DAYS = 30;

/** Furthest ahead a change can be scheduled. */
export const MAX_SCHEDULE_DAYS = 366;

/**
 * Whether `user` may save the document (update access: a site admin or editor, not a reviewer).
 * Only such an editor takes its lock: a reader's lock would refuse the editors' saves.
 */
export async function canEdit(payload: Payload, user: Editor, { collection, id }: DocRef) {
  const req = await createLocalReq({ user }, payload);
  const access = await docAccessOperation({
    id,
    collection: payload.collections[collection]!,
    data: {},
    req,
  }).catch(() => null);
  return Boolean(access?.update);
}

async function canPublish(payload: Payload, user: Editor, { collection, id }: DocRef) {
  const req = await createLocalReq({ user }, payload);
  const access = await docAccessOperation({
    id,
    collection: payload.collections[collection]!,
    data: { _status: 'published' },
    req,
  }).catch(() => null);
  return Boolean(access?.update);
}

const upcomingWhere = ({ collection, id }: DocRef): Where => ({
  and: [
    { taskSlug: { equals: 'schedulePublish' } },
    { waitUntil: { greater_than: new Date().toISOString() } },
    { 'input.doc.relationTo': { equals: collection } },
    { 'input.doc.value': { equals: String(id) } },
  ],
});

/** Scheduled changes of the document that ran and failed lately (not dismissed). */
const failedWhere = ({ collection, id }: DocRef): Where => ({
  and: [
    { taskSlug: { equals: 'schedulePublish' } },
    { hasError: { equals: true } },
    {
      waitUntil: {
        greater_than: new Date(Date.now() - FAILED_SHOWN_DAYS * 86_400_000).toISOString(),
      },
    },
    { 'input.doc.relationTo': { equals: collection } },
    { 'input.doc.value': { equals: String(id) } },
  ],
});

/** Why a job failed, as its error or last log entry says. */
function failureOf(job: { error?: unknown; log?: unknown }): string {
  const message = (value: unknown): string | null => {
    if (typeof value === 'string' && value) return value;
    if (value && typeof value === 'object' && 'message' in value) {
      const text = (value as { message?: unknown }).message;
      if (typeof text === 'string' && text) return text;
    }
    return null;
  };
  const log = Array.isArray(job.log) ? (job.log as { error?: unknown }[]) : [];
  return message(job.error) ?? message(log.at(-1)?.error) ?? 'it could not be done';
}

/**
 * The scheduled changes of a document: the coming ones, then those that ran lately and failed
 * (a publish refused because the draft was not valid then), so no failure goes unseen.
 */
export async function upcoming(payload: Payload, user: Editor, ref: DocRef): Promise<Scheduled[]> {
  if (!(await canPublish(payload, user, ref))) return [];
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: { or: [upcomingWhere(ref), failedWhere(ref)] },
    sort: 'waitUntil',
    limit: 20,
    depth: 0,
    overrideAccess: true,
  });
  return docs.map((job) => ({
    id: Number(job.id),
    type: (job.input as { type?: unknown } | null)?.type === 'unpublish' ? 'unpublish' : 'publish',
    at: String(job.waitUntil),
    ...(job.hasError ? { failed: failureOf(job) } : {}),
  }));
}

export type ScheduleResult = { ok: true } | { ok: false; message: string };

/** Why `at` cannot be scheduled, or null when it can. */
export function scheduleProblem(at: Date, now = Date.now()): string | null {
  if (Number.isNaN(at.getTime())) return 'Choose a date and time.';
  if (at.getTime() < now + 60_000) return 'Choose a time at least a minute from now.';
  if (at.getTime() > now + MAX_SCHEDULE_DAYS * 86_400_000) {
    return 'Choose a time within the next year.';
  }
  return null;
}

export async function schedule(
  payload: Payload,
  user: Editor,
  ref: DocRef,
  type: 'publish' | 'unpublish',
  at: Date,
): Promise<ScheduleResult> {
  const problem = scheduleProblem(at);
  if (problem) return { ok: false, message: problem };
  if (!(await canPublish(payload, user, ref))) {
    return { ok: false, message: `You may not publish this ${nounOf(ref)}.` };
  }
  await payload.jobs.queue({
    task: 'schedulePublish',
    input: {
      type,
      doc: { relationTo: ref.collection, value: String(ref.id) },
      user: { relationTo: 'users', value: user.id },
    },
    waitUntil: at,
  } as never);
  return { ok: true };
}

export async function cancelSchedule(
  payload: Payload,
  user: Editor,
  ref: DocRef,
  jobId: number,
): Promise<boolean> {
  if (!(await canPublish(payload, user, ref))) return false;
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    // A coming change is cancelled; a failed one is dismissed.
    where: { and: [{ id: { equals: jobId } }, { or: [upcomingWhere(ref), failedWhere(ref)] }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (!docs[0]) return false;
  await payload.delete({ collection: 'payload-jobs', id: jobId, overrideAccess: true });
  return true;
}
