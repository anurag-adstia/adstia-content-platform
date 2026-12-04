import "server-only";

import { getPageByPath, getPayloadClient, isDraftMode } from "@/cms";

import { toStoryblokStory, type StoryblokStory } from "./toStoryblok";

/**
 * TRANSITIONAL (removed in P2, see docs/architecture/payload-migration-design.md §6).
 *
 * The page at a URL path, converted to a Storyblok-shaped story so the existing Storyblok
 * components can render it. Reads through the CMS data layer, so it is cached and invalidated
 * on publish; in draft mode (live preview) it returns the latest draft.
 */
export const getPayloadStory = async (path: string): Promise<StoryblokStory | null> => {
  const match = await getPageByPath(path, { draft: await isDraftMode() });
  if (!match) return null;
  // The conversion only reads Payload's schema, never the database.
  const payload = await getPayloadClient();
  return toStoryblokStory(
    payload,
    match.collection,
    match.doc as unknown as Record<string, unknown>
  );
};
