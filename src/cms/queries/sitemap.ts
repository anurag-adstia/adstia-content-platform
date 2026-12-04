import "server-only";

import { CACHE_TAGS } from "@/payload/cacheTags";
import { PAGE_COLLECTION_SLUGS, type PageCollectionSlug } from "@/payload/collections/slugs";

import { cached } from "../cache";
import { getPayloadClient } from "../client";

export type SitemapEntry = {
  /** URL path, e.g. "/" or "/car-insurance/types/gap-insurance". */
  path: string;
  collection: PageCollectionSlug;
  updatedAt: string;
};

/** Every published page that search engines may index, for the sitemap. */
export const getSitemapEntries = (): Promise<SitemapEntry[]> =>
  cached(["sitemap"], [CACHE_TAGS.pages], async () => {
    const payload = await getPayloadClient();
    const perCollection = await Promise.all(
      PAGE_COLLECTION_SLUGS.map(async (collection) => {
        const { docs } = await payload.find({
          collection,
          where: {
            and: [
              { _status: { equals: "published" } },
              // Authors have no SEO tab, so no preventIndex field.
              ...(collection === "authors" ? [] : [{ preventIndex: { not_equals: true } }]),
            ],
          },
          select: { fullSlug: true, updatedAt: true },
          depth: 0,
          pagination: false,
        });
        return docs.flatMap((doc) =>
          doc.fullSlug
            ? [
                {
                  path: doc.fullSlug === "home" ? "/" : `/${doc.fullSlug}`,
                  collection,
                  updatedAt: doc.updatedAt,
                },
              ]
            : []
        );
      })
    );
    return perCollection.flat().sort((a, b) => a.path.localeCompare(b.path));
  });
