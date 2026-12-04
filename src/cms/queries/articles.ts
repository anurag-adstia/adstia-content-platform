import "server-only";

import { cache } from "react";

import { CACHE_TAGS } from "@/payload/cacheTags";

import { cached } from "../cache";
import { getPayloadClient } from "../client";

/** What an article card needs (related articles). */
export type ArticleSummary = {
  /** Stable key: the Storyblok UUID for migrated pages, otherwise the Payload id. */
  key: string;
  collection: "insurance-pages";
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

const loadArticleSummaries = async (): Promise<ArticleSummary[]> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "insurance-pages",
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
    key: articleKey("insurance-pages", doc),
    collection: "insurance-pages" as const,
    title: doc.name,
    fullSlug: doc.fullSlug ?? "",
    productType: doc.productType ?? null,
    imageUrl: typeof doc.seoImage === "object" ? (doc.seoImage?.url ?? null) : null,
    lastUpdated: doc.lastEditorialUpdate ?? doc.firstPublishedAt ?? doc.publishedAt ?? null,
  }));
};

/**
 * Published articles that can appear as related articles (insurance pages, as on Storyblok).
 * Cached across requests and invalidated whenever pages change.
 */
export const getArticleSummaries = cache(
  (): Promise<ArticleSummary[]> =>
    cached(["article-summaries"], [CACHE_TAGS.pages], loadArticleSummaries)
);
