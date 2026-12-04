import "server-only";

import { cache } from "react";

import { CACHE_TAGS } from "@/payload/cacheTags";

import { cached } from "../cache";
import { getPayloadClient } from "../client";

/** Page collections whose pages are articles (they share their fields). */
export type ArticleCollection = "insurance-pages" | "carrier-pages";

/** What an article card needs (related articles). */
export type ArticleSummary = {
  /** Stable key: the Storyblok UUID for migrated pages, otherwise the Payload id. */
  key: string;
  collection: ArticleCollection;
  title: string;
  fullSlug: string;
  productType: string | null;
  imageUrl: string | null;
  /** Editorial date shown on the card. */
  lastUpdated: string | null;
};

/** The key an article is known by in related-article lists (manual picks included). */
export const articleKey = (
  collection: string,
  doc: { id: number | string; storyblokUuid?: string | null }
): string => doc.storyblokUuid || `payload-${collection}-${doc.id}`;

const loadArticleSummaries = async (collection: ArticleCollection): Promise<ArticleSummary[]> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection,
    where: { _status: { equals: "published" } },
    select: {
      name: true,
      fullSlug: true,
      storyblokUuid: true,
      productType: true,
      seoImage: true,
      lastEditorialUpdate: true,
      firstPublishedAt: true,
      publishedAt: true,
    },
    depth: 1,
    pagination: false,
    sort: "-publishedAt",
  });
  return docs.map((doc) => ({
    key: articleKey(collection, doc),
    collection,
    title: doc.name,
    fullSlug: doc.fullSlug ?? "",
    productType: doc.productType ?? null,
    imageUrl: typeof doc.seoImage === "object" ? (doc.seoImage?.url ?? null) : null,
    lastUpdated: doc.lastEditorialUpdate ?? doc.firstPublishedAt ?? doc.publishedAt ?? null,
  }));
};

/**
 * Published articles of one collection, the candidates for related articles: on Storyblok an
 * insurance page picked from insurance pages and a carrier page from carrier pages.
 * Cached across requests and invalidated whenever pages change.
 */
export const getArticleSummaries = cache(
  (collection: ArticleCollection): Promise<ArticleSummary[]> =>
    cached(["article-summaries", collection], [CACHE_TAGS.pages], () =>
      loadArticleSummaries(collection)
    )
);
