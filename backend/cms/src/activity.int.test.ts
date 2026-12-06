import { sql } from '@payloadcms/db-postgres';
import type { PostgresAdapter } from '@payloadcms/db-postgres';
import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { siteSummary } from './endpoints/studio';
import { makeSite, makeUser, testPayload } from '../test/helpers';

/** The activity log (studio-admin.md §7, §11): which changes write which entries, and who reads them. */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let siteA: number;
let siteB: number;
let editor: User;
let otherEditor: User;
let siteAdmin: User;
let outsider: User;

const db = () => (payload.db as unknown as PostgresAdapter).drizzle;

type Row = {
  action: string;
  user_id: number | null;
  user_name: string | null;
  site_id: number | null;
  doc_name: string | null;
  doc_path: string | null;
};

async function entries(collection: string, id: number): Promise<Row[]> {
  const result = await db().execute<Row>(
    sql`select action, user_id, user_name, site_id, doc_name, doc_path from "payload"."activity"
        where doc_collection = ${collection} and doc_id = ${id} order by id`,
  );
  return result.rows;
}
const actions = async (collection: string, id: number) =>
  (await entries(collection, id)).map((row) => row.action);

const as = (user: User) => ({ user, overrideAccess: false }) as const;

beforeAll(async () => {
  payload = await testPayload();
  await makeUser(payload, 'activity-super@test.dev', 'member');
  siteA = (await makeSite(payload, 'activity-a')).id;
  siteB = (await makeSite(payload, 'activity-b')).id;
  editor = (await makeUser(payload, 'activity-editor@test.dev', 'member', [
    { site: siteA, role: 'editor' },
  ]))!;
  otherEditor = (await makeUser(payload, 'activity-editor2@test.dev', 'member', [
    { site: siteA, role: 'editor' },
  ]))!;
  siteAdmin = (await makeUser(payload, 'activity-admin@test.dev', 'member', [
    { site: siteA, role: 'site-admin' },
  ]))!;
  outsider = (await makeUser(payload, 'activity-outsider@test.dev', 'member', [
    { site: siteB, role: 'editor' },
  ]))!;
});

async function newPage(name: string) {
  return payload.create({
    collection: 'pages',
    data: { site: siteA, name, template: 'about' },
    draft: true,
    ...as(editor),
  });
}

const saveDraft = (id: number, data: Record<string, unknown>, user: User = editor) =>
  payload.update({ collection: 'pages', id, data, draft: true, autosave: true, ...as(user) });

describe('activity entries', () => {
  it('records who created a page, with its name and path at the time', async () => {
    const page = await newPage('Created page');
    const [entry] = await entries('pages', page.id);
    expect(entry).toMatchObject({
      action: 'created',
      user_id: editor.id,
      user_name: 'activity-editor@test.dev',
      site_id: siteA,
      doc_name: 'Created page',
      doc_path: page.path,
    });
  });

  it('merges autosaves by the same user into one entry', async () => {
    const page = await newPage('Autosaved');
    await saveDraft(page.id, { name: 'Autosaved 1' });
    await saveDraft(page.id, { name: 'Autosaved 2' });
    await saveDraft(page.id, { name: 'Autosaved 3' });
    const rows = await entries('pages', page.id);
    expect(rows.map((row) => row.action)).toEqual(['created', 'updated']);
    expect(rows[1]!.doc_name).toBe('Autosaved 3');
  });

  it('starts a new entry for another user, after a publish, and after a pause', async () => {
    const page = await newPage('Shared');
    await saveDraft(page.id, { name: 'Shared 1' });
    await saveDraft(page.id, { name: 'Shared 2' }, otherEditor);
    await saveDraft(page.id, { name: 'Shared 3' }, otherEditor);
    expect(await actions('pages', page.id)).toEqual(['created', 'updated', 'updated']);

    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'published' },
      ...as(otherEditor),
    });
    await saveDraft(page.id, { name: 'Shared 4' }, otherEditor);
    expect(await actions('pages', page.id)).toEqual([
      'created',
      'updated',
      'updated',
      'published',
      'updated',
    ]);

    // Eleven minutes later: past the merge window.
    await db().execute(
      sql`update "payload"."activity" set updated_at = updated_at - interval '11 minutes'
          where doc_collection = 'pages' and doc_id = ${page.id}`,
    );
    await saveDraft(page.id, { name: 'Shared 5' }, otherEditor);
    expect((await actions('pages', page.id)).filter((a) => a === 'updated')).toHaveLength(4);
  });

  it('records a draft slug as an update, publishing it as a move, and unpublishing', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Mover', template: 'about', _status: 'published' },
      ...as(editor),
    });
    await saveDraft(page.id, { slug: 'mover-new' });
    expect(await actions('pages', page.id)).toEqual(['created', 'updated']);
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'published', slug: 'mover-new' },
      ...as(editor),
    });
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { _status: 'draft' },
      ...as(editor),
    });
    const rows = await entries('pages', page.id);
    expect(rows.map((row) => row.action)).toEqual(['created', 'updated', 'moved', 'unpublished']);
    expect(rows[2]!.doc_path).toBe('/mover-new');
  });

  it('keeps the name of a deleted page', async () => {
    const page = await newPage('Doomed');
    await payload.delete({ collection: 'pages', id: page.id, ...as(siteAdmin) });
    const rows = await entries('pages', page.id);
    expect(rows.at(-1)).toMatchObject({ action: 'deleted', doc_name: 'Doomed' });
  });

  it('records folders, a renamed folder as moved', async () => {
    const folder = await payload.create({
      collection: 'folders',
      data: { site: siteA, name: 'Guides' },
      ...as(editor),
    });
    await payload.update({
      collection: 'folders',
      id: folder.id,
      data: { name: 'All guides' },
      ...as(editor),
    });
    await payload.update({
      collection: 'folders',
      id: folder.id,
      data: { slug: 'all-guides' },
      ...as(editor),
    });
    expect(await actions('folders', folder.id)).toEqual(['created', 'updated', 'moved']);
  });

  it('records changes without a user as the system, and skips the importer', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'System page', template: 'about' },
      draft: true,
      overrideAccess: true,
    });
    expect((await entries('pages', page.id))[0]).toMatchObject({ user_id: null, user_name: null });

    const imported = await payload.create({
      collection: 'pages',
      data: { site: siteA, name: 'Imported', template: 'about' },
      draft: true,
      overrideAccess: true,
      context: { disableActivity: true },
    });
    expect(await entries('pages', imported.id)).toEqual([]);
  });

  it('is not written when the change rolls back', async () => {
    const page = await newPage('Rolled back');
    // A hook after the activity hook fails: the whole change, entry included, must roll back.
    const hooks = payload.collections.pages.config.hooks.afterChange;
    const failing = () => {
      throw new Error('fails after the activity entry');
    };
    hooks.push(failing);
    try {
      await expect(saveDraft(page.id, { name: 'Never saved' }, otherEditor)).rejects.toThrow(
        'fails after the activity entry',
      );
    } finally {
      hooks.splice(hooks.indexOf(failing), 1);
    }
    expect(await actions('pages', page.id)).toEqual(['created']);
  });
});

describe('activity access', () => {
  it("lets members read their own sites' entries only", async () => {
    const siteOf = (doc: { site?: unknown }) =>
      typeof doc.site === 'object' && doc.site ? (doc.site as { id: number }).id : doc.site;
    const own = await payload.find({ collection: 'activity', limit: 0, depth: 0, ...as(editor) });
    expect(own.totalDocs).toBeGreaterThan(0);
    expect(own.docs.every((doc) => siteOf(doc) === siteA)).toBe(true);
    const other = await payload.find({ collection: 'activity', limit: 0, ...as(outsider) });
    expect(other.totalDocs).toBe(0);
  });

  it('cannot be written, changed or deleted through the API', async () => {
    const data = { site: siteA, action: 'created', docCollection: 'pages', docId: 1 } as const;
    await expect(
      payload.create({ collection: 'activity', data, ...as(siteAdmin) }),
    ).rejects.toThrow();
    const [entry] = (await payload.find({ collection: 'activity', limit: 1, ...as(siteAdmin) }))
      .docs;
    await expect(
      payload.update({
        collection: 'activity',
        id: entry!.id,
        data: { docName: 'x' },
        ...as(siteAdmin),
      }),
    ).rejects.toThrow();
    await expect(
      payload.delete({ collection: 'activity', id: entry!.id, ...as(siteAdmin) }),
    ).rejects.toThrow();
  });
});

describe('site summary', () => {
  it('counts the site for its members, and is not found for others', async () => {
    const summary = await siteSummary(payload, editor, String(siteA));
    expect(summary).toMatchObject({ users: 3, folders: 1, redirects: expect.any(Number) });
    expect(summary!.pages).toBeGreaterThan(3);
    expect(summary!.blocks).toBeGreaterThan(20);
    expect(await siteSummary(payload, outsider, String(siteA))).toBeNull();
    expect(await siteSummary(payload, editor, 'abc')).toBeNull();
    expect(await siteSummary(payload, editor, '999999')).toBeNull();
  });
});
