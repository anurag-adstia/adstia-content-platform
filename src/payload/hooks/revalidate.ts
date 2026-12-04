import { revalidateTag } from "next/cache";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  GlobalAfterChangeHook,
  GlobalBeforeChangeHook,
  PayloadRequest,
} from "payload";

import { CACHE_TAGS } from "../cacheTags";

/**
 * Cache invalidation when content goes live, changes while live, or stops being live.
 *
 * Why the hooks read the live record: Payload's afterChange cannot tell these apart by its
 * arguments. An autosave on a published page and an unpublish both arrive as previous
 * "published" → new "draft", and `previousDoc` is the latest draft, not what is live. So:
 *
 *   doc is published                         → it was published now: invalidate
 *   live before was published, now is not    → it was unpublished: invalidate
 *   anything else (draft edits, new drafts)  → visitors see no change: do nothing
 *
 * "live before" is read in beforeChange and handed to afterChange per request (see liveBefore).
 *
 * Set `context.skipRevalidation` to skip this, e.g. in bulk imports, which then invalidate
 * once at the end.
 */

type Status = "draft" | "published" | null | undefined;

/**
 * "Live before" status per request and document, from beforeChange to afterChange. Kept off
 * `req.context`: the Local API reads made in beforeChange can swap that object for a new one,
 * so afterChange would not see the value. The request object itself stays the same, and a
 * WeakMap entry goes away with it.
 */
const liveBefore = new WeakMap<PayloadRequest, Map<string, Status>>();
const liveKey = (entity: string, id?: number | string) => `${entity}:${id ?? ""}`;
const setLiveBefore = (req: PayloadRequest, key: string, status: Status) => {
  const map = liveBefore.get(req) ?? new Map<string, Status>();
  map.set(key, status);
  liveBefore.set(req, map);
};
const getLiveBefore = (req: PayloadRequest, key: string) => liveBefore.get(req)?.get(key);

/**
 * Invalidates cache tags. Only works inside the Next.js server; elsewhere (Payload CLI,
 * scripts) there is no cache to invalidate, so it logs and moves on.
 */
export const revalidate = (req: PayloadRequest, tags: string[], reason: string) => {
  if (req.context?.skipRevalidation) return;
  for (const tag of tags) {
    try {
      // expire: 0 so the next visitor gets fresh content, not a stale copy while it rebuilds:
      // editors expect to see their publish straight away.
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      req.payload.logger.debug({
        msg: `Cache not invalidated (not running inside Next.js): ${tag}`,
        err: error,
      });
      return;
    }
  }
  req.payload.logger.info(`Cache invalidated (${reason}): ${tags.join(", ")}`);
};

// --- Collections --------------------------------------------------------------------------

const readLiveStatus = async (req: PayloadRequest, collection: string, id: number | string) => {
  const live = await req.payload.findByID({
    collection: collection as "pages",
    id,
    draft: false,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    // No `select` here: with drafts enabled, selecting only _status does not return it.
    req,
  });
  return (live as { _status?: Status } | null)?._status;
};

/** Remembers whether the document is live before this save. */
export const rememberLiveStatus: CollectionBeforeChangeHook = async ({
  collection,
  operation,
  originalDoc,
  req,
  data,
}) => {
  if (operation === "update" && originalDoc?.id !== undefined) {
    const status = await readLiveStatus(req, collection.slug, originalDoc.id);
    setLiveBefore(req, liveKey(collection.slug, originalDoc.id), status);
  }
  return data;
};

/** Invalidates page caches when a page-collection document goes live, changes live or goes offline. */
export const revalidatePagesAfterChange: CollectionAfterChangeHook = async ({
  collection,
  doc,
  req,
}) => {
  if (doc._status === "published") {
    revalidate(req, [CACHE_TAGS.pages], `${collection.slug} ${doc.id} published`);
    return doc;
  }
  if (getLiveBefore(req, liveKey(collection.slug, doc.id)) === "published") {
    const after = await readLiveStatus(req, collection.slug, doc.id);
    if (after !== "published") {
      revalidate(req, [CACHE_TAGS.pages], `${collection.slug} ${doc.id} unpublished`);
    }
  }
  return doc;
};

/** Deleting a live page-collection document invalidates page caches. */
export const revalidatePagesAfterDelete: CollectionAfterDeleteHook = ({ collection, doc, req }) => {
  if (doc?._status === "published") {
    revalidate(req, [CACHE_TAGS.pages], `${collection.slug} ${doc.id} deleted`);
  }
  return doc;
};

/** Media has no drafts: any change or delete can show on pages. */
export const revalidateMediaAfterChange: CollectionAfterChangeHook = ({ doc, req }) => {
  revalidate(req, [CACHE_TAGS.pages], `media ${doc.id} changed`);
  return doc;
};

export const revalidateMediaAfterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  revalidate(req, [CACHE_TAGS.pages], `media ${doc?.id} deleted`);
  return doc;
};

// --- Globals --------------------------------------------------------------------------------

const readLiveGlobalStatus = async (req: PayloadRequest, slug: string) => {
  const live = await req.payload.findGlobal({
    slug: slug as "site-navigation",
    draft: false,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return (live as { _status?: Status })._status;
};

export const rememberLiveGlobalStatus: GlobalBeforeChangeHook = async ({ data, global, req }) => {
  setLiveBefore(req, liveKey(global.slug), await readLiveGlobalStatus(req, global.slug));
  return data;
};

export const revalidateGlobalAfterChange: GlobalAfterChangeHook = async ({ doc, global, req }) => {
  const tag = CACHE_TAGS.global(global.slug);
  if (doc._status === "published") {
    revalidate(req, [tag], `${global.slug} published`);
  } else if (getLiveBefore(req, liveKey(global.slug)) === "published") {
    if ((await readLiveGlobalStatus(req, global.slug)) !== "published") {
      revalidate(req, [tag], `${global.slug} unpublished`);
    }
  }
  return doc;
};
