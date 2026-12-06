import 'server-only';

import { createLocalReq, docAccessOperation, type Payload, type Where } from 'payload';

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

const onPage = (id: number): Where => ({
  and: [{ 'document.relationTo': { equals: 'pages' } }, { 'document.value': { equals: id } }],
});

/** How long a lock lasts after its last touch (Payload's `lockDocuments.duration`, 300 s). */
export function lockSeconds(payload: Payload): number {
  const setting = payload.collections.pages?.config.lockDocuments;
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
  id: number,
  now = Date.now(),
): Promise<LockHolder | null> {
  const { docs } = await payload.find({
    collection: LOCKS,
    where: onPage(id),
    sort: '-updatedAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  const lock = docs[0] as
    { updatedAt: string; createdAt: string; user?: { value?: unknown } | null } | undefined;
  if (!lock) return null;
  if (now - new Date(lock.updatedAt).getTime() > lockSeconds(payload) * 1000) return null;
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

/** Makes `user` the page's lock holder, replacing any lock (Take over does exactly this). */
export async function takeLock(payload: Payload, user: Editor, id: number) {
  await payload.delete({ collection: LOCKS, where: onPage(id), overrideAccess: true });
  await payload.create({
    collection: LOCKS,
    data: {
      document: { relationTo: 'pages', value: id },
      globalSlug: null,
      user: { relationTo: 'users', value: user.id as number },
    } as never,
    overrideAccess: true,
  });
}

/** Opening the page: the lock, unless someone else holds it (then nothing changes). */
export async function openLock(payload: Payload, user: Editor, id: number): Promise<LockResult> {
  const by = await otherHolder(payload, user, id);
  if (by) return { ok: false, by };
  await takeLock(payload, user, id);
  return { ok: true };
}

/** Whether someone else holds the page's lock now (nothing is written). */
export async function checkLock(payload: Payload, user: Editor, id: number): Promise<LockResult> {
  const by = await otherHolder(payload, user, id);
  return by ? { ok: false, by } : { ok: true };
}

/** Leaving the page: the editor's own lock goes (another's stays). */
export async function releaseLock(payload: Payload, user: Editor, id: number) {
  await payload.delete({
    collection: LOCKS,
    where: { and: [onPage(id), { 'user.value': { equals: user.id } }] },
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
  pageId: number,
  limit = 50,
): Promise<VersionRow[]> {
  const { docs } = await payload.findVersions({
    collection: 'pages',
    where: { parent: { equals: pageId } },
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
  pageId: number,
  versionId: number,
  keys: Iterable<string>,
): Promise<Record<string, unknown> | null> {
  const found = await payload
    .findVersionByID({
      collection: 'pages',
      id: String(versionId),
      depth: 0,
      user,
      overrideAccess: false,
    })
    .catch(() => null);
  if (!found || Number(found.parent) !== pageId) return null;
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
}

/** Furthest ahead a change can be scheduled. */
export const MAX_SCHEDULE_DAYS = 366;

async function canPublish(payload: Payload, user: Editor, id: number) {
  const req = await createLocalReq({ user }, payload);
  const access = await docAccessOperation({
    id,
    collection: payload.collections.pages!,
    data: { _status: 'published' },
    req,
  }).catch(() => null);
  return Boolean(access?.update);
}

const upcomingWhere = (id: number): Where => ({
  and: [
    { taskSlug: { equals: 'schedulePublish' } },
    { waitUntil: { greater_than: new Date().toISOString() } },
    { 'input.doc.relationTo': { equals: 'pages' } },
    { 'input.doc.value': { equals: String(id) } },
  ],
});

export async function upcoming(payload: Payload, user: Editor, id: number): Promise<Scheduled[]> {
  if (!(await canPublish(payload, user, id))) return [];
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: upcomingWhere(id),
    sort: 'waitUntil',
    limit: 20,
    depth: 0,
    overrideAccess: true,
  });
  return docs.map((job) => ({
    id: Number(job.id),
    type: (job.input as { type?: unknown } | null)?.type === 'unpublish' ? 'unpublish' : 'publish',
    at: String(job.waitUntil),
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
  id: number,
  type: 'publish' | 'unpublish',
  at: Date,
): Promise<ScheduleResult> {
  const problem = scheduleProblem(at);
  if (problem) return { ok: false, message: problem };
  if (!(await canPublish(payload, user, id))) {
    return { ok: false, message: 'You may not publish this page.' };
  }
  await payload.jobs.queue({
    task: 'schedulePublish',
    input: {
      type,
      doc: { relationTo: 'pages', value: String(id) },
      user: { relationTo: 'users', value: user.id },
    },
    waitUntil: at,
  } as never);
  return { ok: true };
}

export async function cancelSchedule(
  payload: Payload,
  user: Editor,
  id: number,
  jobId: number,
): Promise<boolean> {
  if (!(await canPublish(payload, user, id))) return false;
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: { and: [{ id: { equals: jobId } }, upcomingWhere(id)] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (!docs[0]) return false;
  await payload.delete({ collection: 'payload-jobs', id: jobId, overrideAccess: true });
  return true;
}
