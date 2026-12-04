import "server-only";

import config from "@payload-config";
import { draftMode } from "next/headers";
import { getPayload } from "payload";
import { cache } from "react";

import { PAGE_COLLECTIONS, toStoryblokStory, type StoryblokStory } from "./toStoryblok";

export const getPayloadClient = () => getPayload({ config });

/** Whether the current request is in Next.js draft mode (enabled by /next/preview). */
export const isDraftMode = async () => {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false; // outside a request scope
  }
};

/**
 * Finds a Payload page by its URL path (e.g. "car-insurance/types/gap-insurance", or "home"
 * for "/") and returns it as a Storyblok-shaped story, or null if Payload has no such page.
 *
 * In draft mode (live preview) it returns the latest draft; otherwise only published pages.
 * Cached per request, so the layout, generateMetadata and the page share one lookup.
 */
export const getPayloadStory = cache(async (path: string): Promise<StoryblokStory | null> => {
  const fullSlug = path.replace(/^\/+|\/+$/g, "") || "home";
  if (fullSlug.startsWith(".well-known/") || fullSlug.startsWith("api/")) return null;

  const draft = await isDraftMode();
  const payload = await getPayloadClient();

  const results = await Promise.all(
    PAGE_COLLECTIONS.map((collection) =>
      payload
        .find({
          collection,
          where: draft
            ? { fullSlug: { equals: fullSlug } }
            : { and: [{ fullSlug: { equals: fullSlug } }, { _status: { equals: "published" } }] },
          draft,
          depth: 2,
          limit: 1,
          pagination: false,
        })
        .then((res) => ({ collection, doc: res.docs[0] }))
    )
  );

  const match = results.find((r) => r.doc);
  if (!match) return null;
  return toStoryblokStory(
    payload,
    match.collection,
    match.doc as unknown as Record<string, unknown>
  );
});
