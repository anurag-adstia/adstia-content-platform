import { sql } from '@payloadcms/db-postgres';
import { pageHasFeature } from './pageType';
import {
  ValidationError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeValidateHook,
  type CollectionSlug,
  type PayloadRequest,
} from 'payload';

import { idOf } from '../access/roles';
import { drizzleFor } from '../lib/db';
import {
  AUTHORS_BASE_PATH,
  HOME_PATH,
  joinPath,
  normalizeSegment,
  rebasePath,
  slugify,
} from '../lib/paths';
import { clearRedirectsFrom, recordMove } from '../lib/redirects';
import { enqueue } from './outbox';

type Id = number | string;

/** Collections whose documents have a public URL in `path`. Paths are unique across them per site. */
export const ROUTABLE_COLLECTIONS = ['pages', 'authors'] as const satisfies CollectionSlug[];
type RoutableCollection = (typeof ROUTABLE_COLLECTIONS)[number];

const pick = (
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  key: string,
) => (key in data ? data[key] : originalDoc?.[key]);

async function folderOf(
  req: PayloadRequest,
  folder: unknown,
): Promise<{ path: string; site: Id | null } | null> {
  const id = idOf(folder);
  if (id === null) return null;
  const doc = await req.payload.findByID({
    collection: 'folders',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return { path: String(doc.path ?? ''), site: idOf(doc.site) };
}

async function assertPathFree(args: {
  req: PayloadRequest;
  collection: RoutableCollection;
  ownId: Id | undefined;
  site: Id;
  path: string;
}) {
  const { req, collection, ownId, site, path } = args;
  // Each document's latest draft, and its live row: a page renamed in a draft still holds its
  // old address on the site (and in the unique (site, path) index) until it is published.
  for (const other of ROUTABLE_COLLECTIONS)
    for (const draft of [true, false]) {
      const sameCollection = other === collection && ownId !== undefined;
      const { docs } = await req.payload.find({
        collection: other,
        where: {
          and: [
            { site: { equals: site } },
            { path: { equals: path } },
            ...(sameCollection ? [{ id: { not_equals: ownId } }] : []),
          ],
        },
        draft,
        depth: 0,
        limit: 1,
        pagination: false,
        overrideAccess: true,
        req,
      });
      const clash = docs[0] as { name?: string } | undefined;
      if (clash) {
        throw new ValidationError({
          collection,
          errors: [
            {
              path: 'slug',
              message: draft
                ? `${path} is already used on this site by "${clash.name ?? 'untitled'}".`
                : `${path} is still the live address of "${clash.name ?? 'untitled'}" (renamed, not yet published).`,
            },
          ],
        });
      }
    }
}

/**
 * Computes `slug` (from the name when empty) and `path`, and checks the path is free on the
 * document's site. Pages: folder path + slug ("/" for the homepage type). Authors: /authors/slug.
 */
export const resolvePath =
  (collection: RoutableCollection): CollectionBeforeValidateHook =>
  async ({ data, originalDoc, req }) => {
    if (!data) return data;
    const site = idOf(pick(data, originalDoc, 'site'));

    let path: string | null;
    if (collection === 'pages' && (await pageHasFeature(req, data, originalDoc, 'homepage'))) {
      data.slug = null;
      path = HOME_PATH;
    } else {
      const slug =
        normalizeSegment(pick(data, originalDoc, 'slug')) ??
        slugify(pick(data, originalDoc, 'name'));
      data.slug = slug;
      if (!slug) {
        path = null;
      } else if (collection === 'authors') {
        path = joinPath(AUTHORS_BASE_PATH, slug);
      } else {
        const folder = await folderOf(req, pick(data, originalDoc, 'folder'));
        if (
          folder &&
          site !== null &&
          folder.site !== null &&
          String(folder.site) !== String(site)
        ) {
          throw new ValidationError({
            collection,
            errors: [{ path: 'folder', message: 'The folder belongs to another site.' }],
          });
        }
        path = joinPath(folder?.path, slug);
      }
    }

    data.path = path;
    if (path && site !== null) {
      await assertPathFree({ req, collection, ownId: originalDoc?.id, site, path });
    }
    return data;
  };

/** A published document must have a URL. Drafts may be saved without one while being written. */
export const requirePathOnPublish =
  (collection: RoutableCollection): CollectionBeforeChangeHook =>
  ({ data }) => {
    if (data?._status === 'published' && !data.path) {
      throw new ValidationError({
        collection,
        errors: [{ path: 'slug', message: 'Add a name or slug before publishing.' }],
      });
    }
    return data;
  };

export const setPublishDates: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (data?._status === 'published') {
    const now = new Date().toISOString();
    // The migration brings each document's own publish date.
    data.publishedAt = req.context?.migration && data.publishedAt ? data.publishedAt : now;
    if (!data.firstPublishedAt && !originalDoc?.firstPublishedAt) data.firstPublishedAt = now;
  }
  return data;
};

/** When a published document's URL changes, keep the old URL working with a redirect. */
export const redirectOnMove: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (doc._status !== 'published' || !doc.path) return doc;
  const site = idOf(doc.site);
  if (site === null) return doc;

  if (previousDoc?._status === 'published' && previousDoc.path && previousDoc.path !== doc.path) {
    await recordMove(req, site, previousDoc.path, doc.path);
  } else {
    await clearRedirectsFrom(req, site, doc.path);
  }
  return doc;
};

// ------------------------------------------------------------------------------------------
// Folders
// ------------------------------------------------------------------------------------------

/** Folder `path` = parent path + slug. Rejects cycles and parents from another site. */
export const resolveFolderPath: CollectionBeforeValidateHook = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data;
  const slug =
    normalizeSegment(pick(data, originalDoc, 'slug')) ?? slugify(pick(data, originalDoc, 'name'));
  data.slug = slug;
  const site = idOf(pick(data, originalDoc, 'site'));
  const ownId = originalDoc?.id as Id | undefined;

  // Walk up the parent chain: no cycles, same site.
  const parentId = idOf(pick(data, originalDoc, 'parent'));
  let parentPath = '';
  if (parentId !== null) {
    let cursor: Id | null = parentId;
    let depth = 0;
    while (cursor !== null) {
      if (ownId !== undefined && String(cursor) === String(ownId)) {
        throw new ValidationError({
          collection: 'folders',
          errors: [{ path: 'parent', message: 'A folder cannot be inside itself.' }],
        });
      }
      if (++depth > 20) break;
      const folder = await req.payload.findByID({
        collection: 'folders',
        id: cursor,
        depth: 0,
        overrideAccess: true,
        req,
      });
      if (cursor === parentId) {
        parentPath = String(folder.path ?? '');
        if (site !== null && String(idOf(folder.site)) !== String(site)) {
          throw new ValidationError({
            collection: 'folders',
            errors: [{ path: 'parent', message: 'The parent folder belongs to another site.' }],
          });
        }
      }
      cursor = idOf(folder.parent);
    }
  }

  data.path = slug ? joinPath(parentPath, slug) : null;
  // Author pages live at /authors, and the studio shows them there as a folder of their own.
  if (data.path === AUTHORS_BASE_PATH) {
    throw new ValidationError({
      collection: 'folders',
      errors: [{ path: 'slug', message: `${AUTHORS_BASE_PATH} is where author pages live.` }],
    });
  }
  if (data.path && site !== null) {
    const { docs } = await req.payload.find({
      collection: 'folders',
      where: {
        and: [
          { site: { equals: site } },
          { path: { equals: data.path } },
          ...(ownId !== undefined ? [{ id: { not_equals: ownId } }] : []),
        ],
      },
      depth: 0,
      limit: 1,
      pagination: false,
      overrideAccess: true,
      req,
    });
    if (docs[0]) {
      throw new ValidationError({
        collection: 'folders',
        errors: [
          { path: 'slug', message: `A folder at ${data.path} already exists on this site.` },
        ],
      });
    }
  }
  return data;
};

/**
 * A folder's path changed: move everything inside it.
 * - Child folders are re-saved, so their own hooks recompute and cascade further down.
 * - Pages directly in this folder get their path rewritten with SQL, in the main table and in
 *   every version. Going through the Local API would create a new version per page and could
 *   bury unpublished drafts.
 * - Published pages get a redirect from their old URL.
 */
export const moveFolderContents: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (operation !== 'update' || !previousDoc?.path || !doc.path || previousDoc.path === doc.path)
    return doc;
  const oldPrefix: string = previousDoc.path;
  const newPrefix: string = doc.path;
  const site = idOf(doc.site);

  const children = await req.payload.find({
    collection: 'folders',
    where: { parent: { equals: doc.id } },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  for (const child of children.docs) {
    await req.payload.update({
      collection: 'folders',
      id: child.id,
      data: {},
      overrideAccess: true,
      req,
    });
  }

  const db = await drizzleFor(req);
  const pages = await db.execute<{ id: Id; path: string | null; status: string | null }>(
    sql`select id, path, _status as status from "payload"."pages" where folder_id = ${doc.id}`,
  );
  let movedLivePages = 0;
  for (const page of pages.rows) {
    if (!page.path) continue;
    const newPath = rebasePath(page.path, oldPrefix, newPrefix);
    if (!newPath) continue;
    await db.execute(sql`update "payload"."pages" set path = ${newPath} where id = ${page.id}`);
    // Each version keeps its own slug (a newer draft may have another): only the folder part of
    // its path changes.
    await db.execute(
      sql`update "payload"."_pages_v"
          set version_path = ${newPrefix} || substr(version_path, ${oldPrefix.length + 1})
          where parent_id = ${page.id}
            and left(version_path, ${oldPrefix.length + 1}) = ${`${oldPrefix}/`}`,
    );
    if (page.status === 'published' && site !== null) {
      await recordMove(req, site, page.path, newPath);
      movedLivePages++;
    }
  }
  if (movedLivePages && site !== null) {
    await enqueue(req, {
      type: 'page.moved',
      siteId: Number(site),
      collection: 'folders',
      docId: doc.id,
      path: newPrefix,
      oldPath: oldPrefix,
    });
  }
  return doc;
};

/** Folders must be empty before they can be deleted. */
export const preventDeletingNonEmptyFolder: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const [folders, pages] = await Promise.all([
    req.payload.count({
      collection: 'folders',
      where: { parent: { equals: id } },
      overrideAccess: true,
      req,
    }),
    req.payload.count({
      collection: 'pages',
      where: { folder: { equals: id } },
      overrideAccess: true,
      req,
    }),
  ]);
  if (folders.totalDocs || pages.totalDocs) {
    throw new ValidationError({
      collection: 'folders',
      errors: [
        {
          path: 'name',
          message: `This folder still contains ${folders.totalDocs} folder(s) and ${pages.totalDocs} page(s). Move or delete them first.`,
        },
      ],
    });
  }
};
