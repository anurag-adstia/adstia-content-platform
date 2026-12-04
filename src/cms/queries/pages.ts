import "server-only";

import type { DataFromCollectionSlug } from "payload";
import { cache } from "react";

import { CACHE_TAGS } from "@/payload/cacheTags";
import { PAGE_COLLECTION_SLUGS, type PageCollectionSlug } from "@/payload/collections/slugs";

import { cached } from "../cache";
import { getPayloadClient } from "../client";

/** A page and the collection it lives in (which decides its template). */
export type PageMatch = {
  [C in PageCollectionSlug]: { collection: C; doc: DataFromCollectionSlug<C> };
}[PageCollectionSlug];

export type ReadOptions = {
  /** Return the latest draft instead of the published version. Never cached. */
  draft?: boolean;
};

/** Paths the site never serves from the CMS. */
const SYSTEM_PREFIXES = [".well-known/", "api/", "admin/", "next/", "_next/"];

/**
 * URL path → the `fullSlug` pages are stored under: no leading or trailing slashes, and the
 * homepage is "home". Returns null for paths that cannot be CMS pages.
 */
export const toFullSlug = (path: string): string | null => {
  const slug = path.trim().replace(/^\/+|\/+$/g, "") || "home";
  if (SYSTEM_PREFIXES.some((prefix) => `${slug}/`.startsWith(prefix))) return null;
  return slug;
};

const findPage = async (fullSlug: string, draft: boolean): Promise<PageMatch | null> => {
  const payload = await getPayloadClient();
  const results = await Promise.all(
    PAGE_COLLECTION_SLUGS.map(async (collection) => {
      const { docs } = await payload.find({
        collection,
        where: draft
          ? { fullSlug: { equals: fullSlug } }
          : { and: [{ fullSlug: { equals: fullSlug } }, { _status: { equals: "published" } }] },
        draft,
        depth: 2,
        limit: 1,
        pagination: false,
      });
      return docs[0] ? ({ collection, doc: docs[0] } as PageMatch) : null;
    })
  );
  // PAGE_COLLECTION_SLUGS is in priority order; URLs are unique across collections anyway.
  return results.find((match) => match !== null) ?? null;
};

// React's cache() dedupes by argument identity, so it is keyed on primitives only (an options
// object would be new on every call and never match).
const readPage = cache(async (fullSlug: string, draft: boolean): Promise<PageMatch | null> => {
  if (draft) return findPage(fullSlug, true);
  return cached(["page", fullSlug], [CACHE_TAGS.pages], () => findPage(fullSlug, false));
});

/**
 * The page at a URL path, e.g. "/car-insurance/types/gap-insurance" or "/" for the homepage.
 * Published pages are cached across requests and invalidated on publish; drafts are always
 * read fresh. Deduplicated per request, so the layout, metadata and page share one read.
 */
export const getPageByPath = async (
  path: string,
  { draft = false }: ReadOptions = {}
): Promise<PageMatch | null> => {
  const fullSlug = toFullSlug(path);
  return fullSlug ? readPage(fullSlug, draft) : null;
};
