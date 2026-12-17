/* eslint-disable @typescript-eslint/no-explicit-any -- Payload Local API with dynamic data */
/**
 * Load: writes the snapshot into one site with the Local API. Re-runnable: every document keeps
 * its Storyblok identity in `legacyId` and is updated, never duplicated, on the next run.
 *
 *   pass 1  media: every asset the content uses, downloaded from Storyblok
 *   pass 2  folders: one per parent path ("car-insurance/types")
 *   pass 3  a stub per story (name, URL, identity), so every story has an id to reference
 *   pass 4  full content of every story, published (or draft, if never published), references resolved
 *   pass 5  site settings (navigation, organization)
 *   pass 6  the live site's redirects (redirects.json), as source "migration"
 *
 * The outbox is off while loading; one `site.changed` event at the end refreshes the site.
 */
import path from 'node:path';

import { OUTBOX_TABLE } from '@adstia/ops';
import { sql } from '@payloadcms/db-postgres';
import type { Block, Payload, Where } from 'payload';

import { LEGACY_REDIRECTS } from './redirects';
import {
  legacyIdOf,
  sharedUids,
  splitFullSlug,
  targetOf,
  transformSettings,
  transformStory,
} from './transform';
import type { DocRef, Resolvers, Snapshot, SnapshotStory, StoryblokAsset, Warning } from './types';

/**
 * Writes relax the media alt-text rule, keep publish dates, and skip per-document events and
 * activity entries (migrated content shows no last editor; studio-admin.md §7).
 */
const CONTEXT = { migration: true, disableOutbox: true, disableActivity: true };

type Id = number | string;
type DocCollection = 'pages' | 'authors';

export type LoadResult = {
  warnings: Warning[];
  errors: Warning[];
  media: { created: number; reused: number };
  folders: { created: number; reused: number };
  docs: { created: number; updated: number };
  settings: number;
  redirects: { created: number; updated: number; kept: number };
};

/* ------------------------------------------------------------------ helpers */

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
    if (!value || typeof value !== 'object') return;
    if (value.fieldtype === 'asset') return add(value);
    if (value.type === 'image' && value.attrs?.src) {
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

/** Every parent path of the page stories, parents before children ("a", "a/b", "a/b/c"). */
export function folderPaths(stories: SnapshotStory[]): string[] {
  const paths = new Set<string>();
  for (const story of stories) {
    const target = targetOf(story);
    if (!target || !('template' in target)) continue;
    const { parentPath } = splitFullSlug(story.full_slug);
    const segments = parentPath ? parentPath.split('/') : [];
    segments.forEach((_, i) => paths.add(segments.slice(0, i + 1).join('/')));
  }
  return [...paths].sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
}

/** Folder display name: the name of the story at the folder's own path ("car-insurance/"), else the slug in words. */
export const folderName = (folderPath: string, stories: SnapshotStory[]) => {
  const start = stories.find((s) => s.full_slug.replace(/\/+$/, '') === folderPath);
  if (start?.name) return start.name;
  const slug = folderPath.split('/').pop() ?? folderPath;
  return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

/** Resolves a site path to the story at that path (see Resolvers.path). */
export const pathResolver = (
  stories: SnapshotStory[],
  refOf: (uuid: string) => DocRef | undefined,
) => {
  const normalize = (value: string) =>
    (value.split(/[?#]/)[0] ?? '').replace(/^\/+|\/+$/g, '') || 'home';
  const uuids = new Map(stories.map((story) => [normalize(story.full_slug), story.uuid]));
  return (path: string) => {
    if (path.includes('://')) return undefined;
    const uuid = uuids.get(normalize(path));
    return uuid ? refOf(uuid) : undefined;
  };
};

/** Assets are identified by their Storyblok id, or by URL when they have none. */
const assetKey = (asset: StoryblokAsset) => (asset.id ? `id:${asset.id}` : `url:${asset.filename}`);
const assetLegacyId = (asset: StoryblokAsset) =>
  asset.id ? `storyblok-asset:${asset.id}` : `storyblok-asset-url:${asset.filename}`;

const fileName = (url: string): string => decodeURIComponent(path.basename(new URL(url).pathname));

/** Payload validation errors list the failing fields; include them. */
export const errorText = (error: unknown) => {
  const data = (error as { data?: { errors?: { path?: string; message?: string }[] } })?.data;
  const fields = data?.errors?.map((e) => `${e.path}: ${e.message}`).join('; ');
  if (fields) return `${String(error)} (${fields})`;
  // Database errors: the SQL is long and says little; the cause says what failed.
  const cause = (error as { cause?: { message?: string; detail?: string } })?.cause;
  const message = (String(error).split('\nparams:')[0] ?? '').slice(0, 160);
  return cause?.message
    ? `${cause.message}${cause.detail ? ` (${cause.detail})` : ''} [${message}…]`
    : message;
};

/* ------------------------------------------------------------------ load */

export async function load(
  payload: Payload,
  snapshot: Snapshot,
  options: { site: number; only?: string; fetchAsset?: typeof fetch },
): Promise<LoadResult> {
  const { site, only } = options;
  const fetchAsset = options.fetchAsset ?? fetch;
  const result: LoadResult = {
    warnings: [],
    errors: [],
    media: { created: 0, reused: 0 },
    folders: { created: 0, reused: 0 },
    docs: { created: 0, updated: 0 },
    settings: 0,
    redirects: { created: 0, updated: 0, kept: 0 },
  };
  const blocks = payload.config.blocks as Block[];
  // From the whole snapshot, also with --only, so a story always gets the same ids.
  const shared = sharedUids(snapshot.stories);

  const findByLegacyId = async (collection: string, legacyId: string) => {
    const where: Where = {
      and: [{ site: { equals: site } }, { legacyId: { equals: legacyId } }],
    };
    const { docs } = await payload.find({
      collection: collection as any,
      where,
      draft: true,
      limit: 1,
      depth: 0,
      pagination: false,
      overrideAccess: true,
    });
    return docs[0] as { id: Id } | undefined;
  };

  // Pass 1: media.
  const assets = collectAssets(snapshot);
  const mediaIds = new Map<string, Id>();
  for (const asset of assets) {
    const legacyId = assetLegacyId(asset);
    const existing = await findByLegacyId('media', legacyId);
    if (existing) {
      mediaIds.set(assetKey(asset), existing.id);
      result.media.reused++;
      continue;
    }
    try {
      const response = await fetchAsset(asset.filename!);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = Buffer.from(await response.arrayBuffer());
      const doc = await payload.create({
        collection: 'media',
        context: CONTEXT,
        overrideAccess: true,
        data: { alt: asset.alt || null, title: asset.title || null, legacyId, site } as any,
        file: {
          data,
          name: fileName(asset.filename!),
          size: data.length,
          mimetype: response.headers.get('content-type') || 'application/octet-stream',
        },
      });
      mediaIds.set(assetKey(asset), doc.id);
      result.media.created++;
    } catch (error) {
      result.errors.push({
        where: asset.filename!,
        message: `asset not migrated: ${errorText(error)}`,
      });
    }
  }
  const byUrl = new Map(assets.map((a) => [a.filename, mediaIds.get(assetKey(a))]));
  const resolveMedia = (asset: StoryblokAsset) =>
    mediaIds.get(assetKey(asset)) ?? (asset.filename ? byUrl.get(asset.filename) : undefined);

  // Pass 2: folders, parents first.
  const folderIds = new Map<string, Id>();
  for (const folderPath of folderPaths(snapshot.stories)) {
    const legacyId = `storyblok-folder:${folderPath}`;
    const segments = folderPath.split('/');
    const parentPath = segments.slice(0, -1).join('/');
    const data = {
      name: folderName(folderPath, snapshot.stories),
      slug: segments.at(-1),
      parent: parentPath ? (folderIds.get(parentPath) ?? null) : null,
      site,
      legacyId,
    } as any;
    try {
      const existing = await findByLegacyId('folders', legacyId);
      const doc = existing
        ? await payload.update({
            collection: 'folders',
            id: existing.id,
            data,
            context: CONTEXT,
            overrideAccess: true,
          } as any)
        : await payload.create({
            collection: 'folders',
            data,
            context: CONTEXT,
            overrideAccess: true,
          });
      folderIds.set(folderPath, (doc as { id: Id }).id);
      result.folders[existing ? 'reused' : 'created']++;
    } catch (error) {
      result.errors.push({ where: `folder ${folderPath}`, message: errorText(error) });
    }
  }

  // Pass 3: stubs, so references between stories resolve.
  const docs = new Map<string, DocRef>();
  const stories = snapshot.stories.filter((story) => {
    const target = targetOf(story);
    return target && 'collection' in target;
  });
  const fieldsOf = (collection: DocCollection) => payload.collections[collection].config.fields;
  const quiet = {
    media: resolveMedia,
    story: () => undefined,
    path: () => undefined,
    folder: (p: string) => folderIds.get(p),
  };
  for (const story of stories) {
    const collection = (targetOf(story) as { collection: DocCollection }).collection;
    const existing = await findByLegacyId(collection, legacyIdOf(story));
    if (existing) {
      docs.set(story.uuid, { collection, id: existing.id });
      continue;
    }
    try {
      // The stub is the content without references (they resolve once every story has an id).
      // A normal document with draft status: a draft-only create has no row in the main table.
      const data = transformStory(story, fieldsOf(collection), {
        blocks,
        resolvers: quiet,
        warn: () => {},
        sharedUids: shared,
      });
      const stub = await payload.create({
        collection,
        context: CONTEXT,
        overrideAccess: true,
        data: { ...data, site, _status: 'draft' } as any,
      });
      docs.set(story.uuid, { collection, id: stub.id });
      result.docs.created++;
    } catch (error) {
      result.errors.push({ where: story.full_slug, message: `not created: ${errorText(error)}` });
    }
  }

  const resolvers: Resolvers = {
    media: resolveMedia,
    story: (uuid) => docs.get(uuid),
    path: pathResolver(snapshot.stories, (uuid) => docs.get(uuid)),
    folder: (p) => folderIds.get(p),
  };
  const published = new Set(snapshot.publishedUuids);
  const context = (story: SnapshotStory) => ({
    blocks,
    resolvers,
    sharedUids: shared,
    warn: (where: string, message: string) =>
      result.warnings.push({ where: where || story.full_slug, message }),
  });

  // Pass 4: full content.
  for (const story of stories) {
    if (only && story.full_slug.replace(/\/$/, '') !== only) continue;
    const ref = docs.get(story.uuid);
    if (!ref) continue;
    const collection = ref.collection as DocCollection;
    try {
      const data = transformStory(story, fieldsOf(collection), context(story));
      const isPublished = published.has(story.uuid);
      await payload.update({
        collection,
        id: ref.id,
        context: CONTEXT,
        overrideAccess: true,
        // Stories never published in Storyblok stay drafts (the report lists them).
        data: { ...data, site, _status: isPublished ? 'published' : 'draft' } as any,
        ...(isPublished ? {} : { draft: true }),
      });
      await keepStoryTimestamps(payload, collection, ref.id, story);
      result.docs.updated++;
    } catch (error) {
      result.errors.push({ where: story.full_slug, message: `not saved: ${errorText(error)}` });
    }
  }

  // Pass 5: site settings.
  if (!only) {
    const fields = payload.collections['site-settings'].config.fields;
    let data: Record<string, unknown> = {};
    for (const story of snapshot.stories) {
      const target = targetOf(story);
      if (target && 'settings' in target) {
        data = { ...data, ...transformSettings(story, fields, context(story)) };
      }
    }
    if (Object.keys(data).length) {
      try {
        const { docs: existing } = await payload.find({
          collection: 'site-settings',
          where: { site: { equals: site } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        const current = existing[0];
        // Keep what has no Storyblok source (tracking, a footer disclaimer when Storyblok has none).
        const merged = {
          ...data,
          site,
          _status: 'published',
          mainFooter: {
            ...(data.mainFooter as object),
            footerDisclaimer:
              (data.mainFooter as { footerDisclaimer?: unknown } | undefined)?.footerDisclaimer ??
              current?.mainFooter?.footerDisclaimer ??
              null,
          },
        };
        if (current) {
          await payload.update({
            collection: 'site-settings',
            id: current.id,
            data: merged as any,
            context: CONTEXT,
            overrideAccess: true,
          });
        } else {
          await payload.create({
            collection: 'site-settings',
            data: merged as any,
            context: CONTEXT,
            overrideAccess: true,
          });
        }
        result.settings++;
      } catch (error) {
        result.errors.push({ where: 'site-settings', message: `not saved: ${errorText(error)}` });
      }
    }
  }

  // Pass 6: redirects. One a person created or changed (source not "migration") is kept as it is.
  if (!only) {
    for (const redirect of LEGACY_REDIRECTS) {
      try {
        const { docs: existing } = await payload.find({
          collection: 'redirects',
          where: { and: [{ site: { equals: site } }, { from: { equals: redirect.from } }] },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        });
        const current = existing[0];
        const data = { ...redirect, site, type: '301', source: 'migration' } as const;
        if (!current) {
          await payload.create({
            collection: 'redirects',
            data: data as any,
            context: CONTEXT,
            overrideAccess: true,
          });
          result.redirects.created++;
        } else if (current.source === 'migration') {
          await payload.update({
            collection: 'redirects',
            id: current.id,
            data: data as any,
            context: CONTEXT,
            overrideAccess: true,
          });
          result.redirects.updated++;
        } else {
          result.redirects.kept++;
          if (current.to !== redirect.to) {
            result.warnings.push({
              where: `redirect ${redirect.from}`,
              message: `kept the site's own redirect (to ${current.to}), not the live site's (${redirect.to})`,
            });
          }
        }
      } catch (error) {
        result.errors.push({
          where: `redirect ${redirect.from}`,
          message: `not saved: ${errorText(error)}`,
        });
      }
    }
  }

  // One event refreshes every cached read of the site (the worker revalidates the web).
  await (payload.db as any).drizzle.execute(
    sql`insert into ${sql.raw(OUTBOX_TABLE)} (type, site_id, payload) values ('site.changed', ${Number(site)}, '{"source":"legacy-migration"}'::jsonb)`,
  );

  return result;
}

/**
 * Payload sets createdAt and updatedAt on every save. The site shows a page's last save time as
 * its "Updated" date (as Storyblok's updated_at), so the migration writes Storyblok's values
 * straight into the table; later saves in Payload update them as usual.
 */
async function keepStoryTimestamps(
  payload: Payload,
  collection: DocCollection,
  id: Id,
  story: SnapshotStory,
) {
  const table = sql.raw(`"payload"."${collection}"`);
  await (payload.db as any).drizzle.execute(
    sql`update ${table} set created_at = ${story.created_at}, updated_at = ${story.updated_at} where id = ${id}`,
  );
}
