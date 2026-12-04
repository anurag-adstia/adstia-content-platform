/* eslint-disable @typescript-eslint/no-explicit-any -- Payload Local API with dynamic collections */
/**
 * Load: writes the snapshot into Payload with the Local API. Re-runnable: media are matched by
 * storyblokAssetId (or file name), documents by storyblokUuid, so a second run updates instead of
 * duplicating.
 *
 *   pass 1  media: every asset the content uses, downloaded from Storyblok
 *   pass 2  a stub per story (name, URL, UUID), so every story has an id to reference
 *   pass 3  full content of every story, published, with references resolved
 *   pass 4  globals (navigation, site schema)
 */
import path from "node:path";

import { sql } from "@payloadcms/db-postgres";
import type { Block, CollectionSlug, Payload } from "payload";

import { CONTENT_TYPE_TARGETS, sharedUids, transformGlobal, transformStory } from "./transform";
import type { DocRef, Resolvers, Snapshot, SnapshotStory, StoryblokAsset, Warning } from "./types";

/** Writes skip cache revalidation (no Next server here) and relax the media alt-text rule. */
const CONTEXT = { skipRevalidation: true, migration: true };

export type LoadResult = {
  warnings: Warning[];
  errors: Warning[];
  media: { created: number; reused: number };
  docs: { created: number; updated: number };
  globals: number;
};

/** Every asset in the content: asset fields and rich-text images. */
export function collectAssets(snapshot: Snapshot): StoryblokAsset[] {
  const assets = new Map<string, StoryblokAsset>();
  const add = (asset: StoryblokAsset) => {
    if (!asset.filename) return;
    const key = assetKey(asset);
    if (!assets.has(key)) assets.set(key, asset);
  };
  const walk = (value: any): void => {
    if (Array.isArray(value)) return value.forEach(walk);
    if (!value || typeof value !== "object") return;
    if (value.fieldtype === "asset") return add(value);
    if (value.type === "image" && value.attrs?.src) {
      return add({
        id: value.attrs.id,
        filename: value.attrs.src,
        alt: value.attrs.alt,
        title: value.attrs.title,
      });
    }
    Object.values(value).forEach(walk);
  };
  snapshot.stories.forEach((story) => walk(story.content));
  return [...assets.values()];
}

/** Resolves a site path to the story at that path (see Resolvers.path). */
export const pathResolver = (
  stories: SnapshotStory[],
  refOf: (uuid: string) => DocRef | undefined
) => {
  const normalize = (value: string) => value.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "") || "home";
  const uuids = new Map(stories.map((story) => [normalize(story.full_slug), story.uuid]));
  return (path: string) => {
    if (path.includes("://")) return undefined;
    const uuid = uuids.get(normalize(path));
    return uuid ? refOf(uuid) : undefined;
  };
};

/** Assets are identified by their Storyblok id, or by URL when they have none. */
const assetKey = (asset: StoryblokAsset) => (asset.id ? `id:${asset.id}` : `url:${asset.filename}`);

const fileName = (url: string) => decodeURIComponent(path.basename(new URL(url).pathname));

async function loadMedia(payload: Payload, assets: StoryblokAsset[], result: LoadResult) {
  const ids = new Map<string, number | string>();
  for (const asset of assets) {
    const name = fileName(asset.filename!);
    const existing = await payload.find({
      collection: "media",
      where: asset.id ? { storyblokAssetId: { equals: asset.id } } : { filename: { equals: name } },
      limit: 1,
      depth: 0,
      pagination: false,
    });
    if (existing.docs[0]) {
      ids.set(assetKey(asset), existing.docs[0].id);
      result.media.reused++;
      continue;
    }
    try {
      const response = await fetch(asset.filename!);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = Buffer.from(await response.arrayBuffer());
      const doc = await payload.create({
        collection: "media",
        context: CONTEXT,
        data: {
          alt: asset.alt || null,
          title: asset.title || null,
          storyblokAssetId: asset.id || null,
        } as any,
        file: {
          data,
          name,
          size: data.length,
          mimetype: response.headers.get("content-type") || "application/octet-stream",
        },
      });
      ids.set(assetKey(asset), doc.id);
      result.media.created++;
    } catch (error) {
      result.errors.push({
        where: asset.filename!,
        message: `asset not migrated: ${String(error)}`,
      });
    }
  }
  return ids;
}

const findByUuid = async (payload: Payload, collection: string, uuid: string) => {
  const { docs } = await payload.find({
    collection: collection as any,
    where: { storyblokUuid: { equals: uuid } },
    draft: true,
    limit: 1,
    depth: 0,
    pagination: false,
  });
  return docs[0] as { id: number | string } | undefined;
};

export async function load(
  payload: Payload,
  snapshot: Snapshot,
  options: { only?: string } = {}
): Promise<LoadResult> {
  const result: LoadResult = {
    warnings: [],
    errors: [],
    media: { created: 0, reused: 0 },
    docs: { created: 0, updated: 0 },
    globals: 0,
  };
  const blocks = payload.config.blocks as Block[];
  // From the whole snapshot, also with --only, so a story always gets the same ids.
  const shared = sharedUids(snapshot.stories);

  // Pass 1: media.
  const assets = collectAssets(snapshot);
  const media = await loadMedia(payload, assets, result);
  const byUrl = new Map(assets.map((a) => [a.filename, media.get(assetKey(a))]));

  const resolveMedia = (asset: StoryblokAsset) =>
    media.get(assetKey(asset)) ?? (asset.filename ? byUrl.get(asset.filename) : undefined);

  // Pass 2: stubs, so references between stories resolve.
  const docs = new Map<string, DocRef>();
  const pages = snapshot.stories.filter((story) => {
    const target = CONTENT_TYPE_TARGETS[story.content?.component];
    return target && "collection" in target;
  });
  for (const story of pages) {
    const target = CONTENT_TYPE_TARGETS[story.content.component] as {
      collection: string;
      pageType?: string;
    };
    const existing = await findByUuid(payload, target.collection, story.uuid);
    if (existing) {
      docs.set(story.uuid, { collection: target.collection, id: existing.id });
      continue;
    }
    try {
      // The stub is the content without references (they resolve once every story has an id),
      // so required fields are filled. A normal document with draft status: a draft-only create
      // (draft: true) has no row in the main table, and publishing it later fails.
      const fields = payload.collections[target.collection as CollectionSlug].config.fields;
      const data = transformStory(story, fields, {
        blocks,
        resolvers: { media: resolveMedia, story: () => undefined, path: () => undefined },
        warn: () => {},
        sharedUids: shared,
      });
      const stub = await payload.create({
        collection: target.collection as any,
        context: CONTEXT,
        data: { ...data, _status: "draft" } as any,
      });
      docs.set(story.uuid, { collection: target.collection, id: stub.id });
      result.docs.created++;
    } catch (error) {
      result.errors.push({ where: story.full_slug, message: `not created: ${errorText(error)}` });
    }
  }

  const resolvers: Resolvers = {
    media: resolveMedia,
    story: (uuid) => docs.get(uuid),
    path: pathResolver(snapshot.stories, (uuid) => docs.get(uuid)),
  };
  const published = new Set(snapshot.publishedUuids);
  const context = (story: SnapshotStory) => ({
    blocks,
    resolvers,
    sharedUids: shared,
    warn: (where: string, message: string) =>
      result.warnings.push({ where: where || story.full_slug, message }),
  });

  // Pass 3: full content, published.
  for (const story of pages) {
    if (options.only && story.full_slug.replace(/\/$/, "") !== options.only) continue;
    const ref = docs.get(story.uuid);
    if (!ref) continue;
    const fields = payload.collections[ref.collection as CollectionSlug].config.fields;
    try {
      const data = transformStory(story, fields, context(story));
      await payload.update({
        collection: ref.collection as any,
        id: ref.id,
        context: CONTEXT,
        // Stories never published in Storyblok stay drafts (the report lists them).
        data: { ...data, _status: published.has(story.uuid) ? "published" : "draft" } as any,
        ...(published.has(story.uuid) ? {} : { draft: true }),
      });
      await keepStoryTimestamps(payload, ref, story);
      result.docs.updated++;
    } catch (error) {
      result.errors.push({ where: story.full_slug, message: `not saved: ${errorText(error)}` });
    }
  }

  // Pass 4: globals.
  for (const story of snapshot.stories) {
    const target = CONTENT_TYPE_TARGETS[story.content?.component];
    if (!target || !("global" in target) || options.only) continue;
    const config = payload.config.globals.find((g) => g.slug === target.global);
    if (!config) continue;
    try {
      const data = transformGlobal(story, config.fields, context(story));
      await payload.updateGlobal({
        slug: target.global as any,
        context: CONTEXT,
        data: { ...data, ...(config.versions ? { _status: "published" } : {}) } as any,
      });
      result.globals++;
    } catch (error) {
      result.errors.push({ where: story.full_slug, message: `not saved: ${errorText(error)}` });
    }
  }

  return result;
}

/**
 * Payload sets createdAt and updatedAt on every save. The site shows a page's last save time as
 * its "Updated" date (as Storyblok's updated_at), so the migration writes Storyblok's values
 * straight into the table; later saves in Payload update them as usual.
 */
async function keepStoryTimestamps(payload: Payload, ref: DocRef, story: SnapshotStory) {
  const table = sql.identifier(ref.collection.replace(/-/g, "_"));
  await (
    payload.db as unknown as { drizzle: { execute: (query: unknown) => Promise<unknown> } }
  ).drizzle.execute(
    sql`update ${table} set created_at = ${story.created_at}, updated_at = ${story.updated_at} where id = ${ref.id}`
  );
}

/** Payload validation errors list the failing fields; include them. */
const errorText = (error: unknown) => {
  const data = (error as { data?: { errors?: { path?: string; message?: string }[] } })?.data;
  const fields = data?.errors?.map((e) => `${e.path}: ${e.message}`).join("; ");
  if (fields) return `${String(error)} (${fields})`;
  // Database errors: the SQL is long and says little; the cause says what failed.
  const cause = (error as { cause?: { message?: string; detail?: string } })?.cause;
  const message = String(error).split("\nparams:")[0].slice(0, 160);
  return cause?.message
    ? `${cause.message}${cause.detail ? ` (${cause.detail})` : ""} [${message}…]`
    : message;
};
