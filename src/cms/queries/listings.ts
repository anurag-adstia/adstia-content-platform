import "server-only";

import { cache } from "react";

import type { ListingSource } from "@/lib/content/listings";
import { CACHE_TAGS } from "@/payload/cacheTags";

import { cached } from "../cache";
import { getPayloadClient } from "../client";
import { articleKey, type ArticleCollection } from "./articles";

/** Collections whose pages appear in listings (the knowledge hub, archive, author pages). */
const LISTING_COLLECTIONS: ArticleCollection[] = ["insurance-pages", "carrier-pages"];

const loadListingSources = async (): Promise<ListingSource[]> => {
  const payload = await getPayloadClient();
  const lists = await Promise.all(
    LISTING_COLLECTIONS.map(async (collection) => {
      const { docs } = await payload.find({
        collection,
        where: { _status: { equals: "published" } },
        select: {
          name: true,
          fullSlug: true,
          storyblokUuid: true,
          seoImage: true,
          storyTags: true,
          author: true,
          lastEditorialUpdate: true,
          firstPublishedAt: true,
          publishedAt: true,
        },
        // Media url is computed from the filename (and storage prefix), so select those too.
        populate: {
          media: { url: true, alt: true, filename: true, prefix: true },
          authors: { name: true },
        },
        depth: 1,
        pagination: false,
        sort: "-firstPublishedAt",
      });
      return docs.map((doc): ListingSource => {
        const image = typeof doc.seoImage === "object" ? doc.seoImage : null;
        return {
          key: articleKey(collection, doc),
          collection,
          fullSlug: doc.fullSlug ?? "",
          title: doc.name,
          excerpt: null,
          imageUrl: image?.url ?? null,
          imageAlt: image?.alt || doc.name,
          // As on Storyblok: lastEditorialUpdate || published_at || first_published_at.
          lastUpdated: doc.lastEditorialUpdate ?? doc.publishedAt ?? doc.firstPublishedAt ?? null,
          firstPublishedAt: doc.firstPublishedAt ?? null,
          tags: doc.storyTags ?? [],
          authorIds: (doc.author ?? []).map((author) =>
            typeof author === "object" ? author.id : author
          ),
        };
      });
    })
  );
  return lists.flat();
};

/**
 * Every published article that listings choose from, with its tags, authors and dates.
 * Cached across requests and invalidated whenever pages change; listings filter and sort it in
 * memory (src/lib/content/listings.ts), which suits a site of a few hundred articles.
 */
export const getListingSources = cache(
  (): Promise<ListingSource[]> =>
    cached(["listing-sources"], [CACHE_TAGS.pages], loadListingSources)
);
