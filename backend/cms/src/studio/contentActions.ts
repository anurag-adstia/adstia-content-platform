import type { ContentAction, ContentActionResult, ContentItem } from '@adstia/sdk';
import type { Payload, PayloadRequest } from 'payload';

import { idOf } from '../access/roles';

/**
 * Bulk actions of the content list (studio-admin.md §12): publish, unpublish, move, delete.
 * One document at a time, each its own Local API call (own transaction) with the user's own
 * access, so a refusal is reported for that document and does not undo the others.
 */

type User = NonNullable<PayloadRequest['user']>;

export const CONTENT_ACTIONS = [
  'publish',
  'unpublish',
  'move',
  'delete',
] as const satisfies ContentAction[];
export const MAX_ITEMS = 100;

export type ActionItem = ContentItem;
export type ActionResult = ContentActionResult;

export interface ActionRequest {
  action: ContentAction;
  items: ActionItem[];
  /** Move: the target folder, null for the top level. */
  folder: number | null;
}

/** Checks the request body. Pure. */
export function parseActionRequest(body: unknown): ActionRequest | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Expected a JSON body.' };
  const { action, items, folder } = body as Record<string, unknown>;
  if (!CONTENT_ACTIONS.includes(action as ContentAction)) return { error: 'Unknown action.' };
  if (!Array.isArray(items) || items.length === 0) return { error: 'Nothing selected.' };
  if (items.length > MAX_ITEMS) return { error: `At most ${MAX_ITEMS} at a time.` };
  const parsed: ActionItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const { collection, id } = (item ?? {}) as Record<string, unknown>;
    if (
      (collection !== 'pages' && collection !== 'folders' && collection !== 'authors') ||
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      return { error: 'Each item needs a collection (pages, folders or authors) and an id.' };
    }
    const key = `${collection}:${id}`;
    if (!seen.has(key)) parsed.push({ collection, id });
    seen.add(key);
  }
  if (action === 'move' && folder !== null && !(typeof folder === 'number' && folder > 0)) {
    return { error: 'Move needs a folder id, or null for the top level.' };
  }
  return { action: action as ContentAction, items: parsed, folder: (folder as number) ?? null };
}

/** A refusal of the studio's own (not Payload's). */
class Refused extends Error {}

const VERBS: Record<ContentAction, string> = {
  publish: 'publish',
  unpublish: 'unpublish',
  move: 'move',
  delete: 'delete',
};

/** Why Payload refused, in a sentence for the editor. */
export function refusal(error: unknown, action: ContentAction): string {
  const caught = error as {
    status?: number;
    message?: string;
    data?: { errors?: { message?: string }[] };
  };
  if (error instanceof Refused) return error.message;
  const detail = caught?.data?.errors?.find((entry) => entry.message)?.message;
  if (detail) return detail;
  if (caught?.status === 403) return `You may not ${VERBS[action]} this.`;
  if (caught?.status === 404) return 'Not found: it may have been deleted.';
  return caught?.message || 'It could not be done.';
}

const ownAccess = (user: User) => ({ user, overrideAccess: false, depth: 0 }) as const;

/** Runs the action on each item of `site` and reports each one. */
export async function runContentAction(
  payload: Payload,
  user: User,
  site: number,
  request: ActionRequest,
): Promise<ActionResult[]> {
  const { action, items, folder } = request;

  if (action === 'move' && folder !== null) {
    const target = await payload
      .findByID({ collection: 'folders', id: folder, ...ownAccess(user) })
      .catch(() => null);
    if (!target || Number(idOf(target.site)) !== site) {
      return items.map((item) => ({
        ...item,
        ok: false,
        message: 'The target folder was not found.',
      }));
    }
  }

  const results: ActionResult[] = [];
  for (const item of items) {
    try {
      const note = await runOne(payload, user, site, action, item, folder);
      results.push(note === null ? { ...item, ok: true } : { ...item, ok: true, note });
    } catch (error) {
      results.push({ ...item, ok: false, message: refusal(error, action) });
    }
  }
  return results;
}

/** One item; returns a note for the editor, or null. Throws to refuse. */
async function runOne(
  payload: Payload,
  user: User,
  site: number,
  action: ContentAction,
  item: ActionItem,
  folder: number | null,
): Promise<string | null> {
  const access = ownAccess(user);
  if (item.collection === 'folders') {
    const doc = await payload.findByID({ collection: 'folders', id: item.id, ...access });
    if (Number(idOf(doc.site)) !== site) throw new Refused('Not found: it may have been deleted.');
    if (action === 'publish' || action === 'unpublish') {
      throw new Refused(`Folders are not ${action}ed: select the pages in them.`);
    }
    if (action === 'delete') {
      await payload.delete({ collection: 'folders', id: item.id, ...access });
      return null;
    }
    if (idOf(doc.parent) === folder || (idOf(doc.parent) === null && folder === null)) {
      return 'Already there.';
    }
    await payload.update({
      collection: 'folders',
      id: item.id,
      data: { parent: folder },
      ...access,
    });
    return null;
  }

  // Pages and authors: the live row, and the latest version (a newer draft, if any).
  const { collection } = item;
  if (collection === 'authors' && action === 'move') {
    throw new Refused('Authors stay in the Authors folder.');
  }
  const live = await payload.findByID({ collection, id: item.id, ...access });
  if (Number(idOf(live.site)) !== site) throw new Refused('Not found: it may have been deleted.');
  const latest = await payload.findByID({
    collection,
    id: item.id,
    draft: true,
    ...access,
  });
  const isLive = live._status === 'published';
  const changed = isLive && latest._status !== 'published';

  switch (action) {
    case 'publish':
      if (isLive && !changed) return 'Already published.';
      // Payload builds the update on the latest version: this publishes the draft.
      await payload.update({
        collection,
        id: item.id,
        data: { _status: 'published' },
        ...access,
      });
      return null;
    case 'unpublish':
      if (!isLive) return 'Was not published.';
      await payload.update({
        collection,
        id: item.id,
        data: { _status: 'draft' },
        ...access,
      });
      return null;
    case 'delete':
      await payload.delete({ collection, id: item.id, ...access });
      return null;
    case 'move': {
      const folderOf = (latest as { folder?: unknown }).folder;
      if ((idOf(folderOf) ?? null) === folder) return 'Already there.';
      if (isLive && !changed) {
        // No newer draft: the live page moves (a redirect is added from its old address).
        await payload.update({ collection: 'pages', id: item.id, data: { folder }, ...access });
        return null;
      }
      // A plain update would publish or unpublish the newer draft: move the draft only.
      await payload.update({
        collection: 'pages',
        id: item.id,
        data: { folder },
        draft: true,
        ...access,
      });
      return changed ? 'Moved in the draft: the live page moves when it is published.' : null;
    }
  }
}
