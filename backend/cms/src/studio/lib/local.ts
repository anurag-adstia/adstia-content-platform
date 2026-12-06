import 'server-only';

import type {
  ActivityEntry,
  ContentAction,
  ContentActionResult,
  ContentFilters,
  ContentItem,
  ContentList,
  ContentParams,
  FieldError,
  LivePage,
  SiteSummary,
  StudioSchema,
} from '@adstia/sdk';
import type { Page, Site, User } from '@adstia/types';
import { APIError, type Payload, type PayloadRequest, type Where } from 'payload';

import { env } from '@/env';
import { issuePreviewToken, siteSummary, studioSchema } from '@/endpoints/studio';
import { contentFilters, listContent, memberSite, parseContentQuery } from '@/studio/content';
import { parseActionRequest, runContentAction } from '@/studio/contentActions';

/**
 * The studio's reads and writes, made in the CMS's own process (studio-in-admin.md §4, step 4)
 * instead of over its HTTP API. Every call runs as the signed-in editor with
 * `overrideAccess: false`, so Payload's access rules decide exactly what they did over HTTP, and
 * the results have the shapes the HTTP client returned, so the screens did not change. Nothing
 * here is cached.
 */

export type Editor = NonNullable<PayloadRequest['user']>;

/** A refusal (a 4xx) as a result: its status, message and the fields Payload names. */
export interface Refusal {
  ok: false;
  status: number;
  message: string;
  fieldErrors: FieldError[];
}

export type SaveResult = { ok: true; doc: Page } | Refusal;

/** Payload's refusal of a request, as the HTTP API reported it; anything else is thrown. */
export function refusalOf(error: unknown): Refusal | null {
  if (!(error instanceof APIError) || error.status < 400 || error.status >= 500) return null;
  const fieldErrors: FieldError[] = [];
  const data = error.data as { errors?: { path?: unknown; message?: unknown }[] } | undefined;
  for (const field of data?.errors ?? []) {
    if (typeof field.path === 'string' && typeof field.message === 'string') {
      fieldErrors.push({ path: field.path, message: field.message });
    }
  }
  return {
    ok: false,
    status: error.status,
    message: error.message || 'The change could not be saved.',
    fieldErrors,
  };
}

/** The result of `write`, or Payload's refusal of it. */
async function refusable<T>(write: () => Promise<T>): Promise<{ ok: true; doc: T } | Refusal> {
  try {
    return { ok: true, doc: await write() };
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal) return refusal;
    throw error;
  }
}

/** What `read` returns, or null when Payload refuses it with one of `statuses`. */
async function nullOn<T>(statuses: number[], read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof APIError && statuses.includes(error.status)) return null;
    throw error;
  }
}

const SLUG = /^[a-z][a-z0-9-]*$/;

const selectOf = (keys: string[] | undefined) =>
  keys && Object.fromEntries(keys.map((key) => [key, true]));

/** The studio's calls, made as `user`. */
export function studioAs(payload: Payload, user: Editor) {
  const as = { user, overrideAccess: false } as const;
  // The generated collection types are wider than what a slug from the schema needs here.
  const collectionOf = (slug: string) => {
    if (!SLUG.test(slug)) throw new Error(`Bad collection "${slug}"`);
    return slug as 'pages';
  };

  return {
    /** The signed-in editor. */
    me: async (): Promise<User> => user as unknown as User,

    /** The form schema: page fields and every block. */
    schema: async (): Promise<StudioSchema> => studioSchema(payload),

    /** A page's latest draft at `depth` (0: relationships are ids), or null if unreadable. */
    page: (id: number, depth = 0) =>
      nullOn(
        [403, 404],
        async () =>
          (await payload.findByID({ collection: 'pages', id, draft: true, depth, ...as })) as Page,
      ),

    /** Saves changed top-level fields into the page's draft, as an autosave. */
    saveDraft: (id: number, data: Record<string, unknown>): Promise<SaveResult> =>
      refusable(
        async () =>
          (await payload.update({
            collection: 'pages',
            id,
            data,
            draft: true,
            autosave: true,
            depth: 0,
            ...as,
          })) as Page,
      ),

    /** Publishes the page's latest saved draft, or takes the page off the site. */
    setPageStatus: (id: number, status: 'published' | 'draft'): Promise<SaveResult> =>
      refusable(
        async () =>
          (await payload.update({
            collection: 'pages',
            id,
            data: { _status: status },
            depth: 0,
            ...as,
          })) as Page,
      ),

    /** The live page (not its draft): status, address and publishing dates; null if unreadable. */
    livePage: (id: number) =>
      nullOn([403, 404], async () => {
        const page = await payload.findByID({
          collection: 'pages',
          id,
          depth: 0,
          select: {
            _status: true,
            path: true,
            publishedAt: true,
            firstPublishedAt: true,
            createdAt: true,
            updatedAt: true,
          },
          ...as,
        });
        return page as unknown as LivePage;
      }),

    /** Documents of a collection, read with the editor's access; only `select`ed fields. */
    async findDocuments(
      collection: string,
      options: {
        where?: Record<string, unknown>;
        select?: string[];
        limit?: number;
        sort?: string;
      },
    ): Promise<Record<string, unknown>[]> {
      const slug = collectionOf(collection);
      const { docs } = await payload.find({
        collection: slug,
        where: options.where as Where | undefined,
        select: selectOf(options.select),
        limit: options.limit ?? 20,
        sort: options.sort,
        depth: 0,
        draft: slug === 'pages',
        ...as,
      });
      return docs as unknown as Record<string, unknown>[];
    },

    /** Every site the editor's account can read. */
    async sites(): Promise<Site[]> {
      const { docs } = await payload.find({
        collection: 'sites',
        depth: 0,
        limit: 500,
        sort: 'name',
        ...as,
      });
      return docs as Site[];
    },

    /** Creates a document (as a draft if asked); refusals are results. */
    create: <T = Record<string, unknown>>(
      collection: string,
      data: Record<string, unknown>,
      { draft = false }: { draft?: boolean } = {},
    ): Promise<{ ok: true; doc: T } | Refusal> =>
      refusable(
        async () =>
          (await payload.create({
            collection: collectionOf(collection),
            // A draft skips the fields required only for publishing: a page is filled in later.
            data: data as never,
            draft,
            depth: 0,
            ...as,
          })) as T,
      ),

    /** Saves the signed-in user's studio favourites (only their own: CMS access). */
    async saveFavorites(userId: number, favorites: { sites: number[]; pages: number[] }) {
      await payload.update({
        collection: 'users',
        id: userId,
        data: { studioFavorites: favorites },
        depth: 0,
        ...as,
      });
    },

    /** A site (its domains give the preview's address), or null. */
    site: (id: number) =>
      nullOn(
        [403, 404],
        async () => (await payload.findByID({ collection: 'sites', id, depth: 0, ...as })) as Site,
      ),

    /** The dashboard's counts for a site; null if the editor has no role on it. */
    siteSummary: (siteId: number): Promise<SiteSummary | null> =>
      siteSummary(payload, user, siteId),

    /** A site's latest activity, newest first; only one user's, or one page's, if given. */
    async activity(
      siteId: number,
      { userId, page, limit = 20 }: { userId?: number; page?: number; limit?: number } = {},
    ): Promise<ActivityEntry[]> {
      const where: Where = { site: { equals: siteId } };
      if (userId !== undefined) where.user = { equals: userId };
      if (page !== undefined) {
        where.docCollection = { equals: 'pages' };
        where.docId = { equals: page };
      }
      const { docs } = await payload.find({
        collection: 'activity',
        where,
        depth: 0,
        limit,
        sort: '-updatedAt',
        select: {
          user: true,
          userName: true,
          action: true,
          docCollection: true,
          docId: true,
          docName: true,
          docPath: true,
          updatedAt: true,
        },
        ...as,
      });
      return docs as unknown as ActivityEntry[];
    },

    /** A screen of the content list; null if the site or folder is unknown. */
    async content(siteId: number, params: ContentParams = {}): Promise<ContentList | null> {
      // The same parameters the HTTP endpoint read, checked by the same parser.
      const query = new URLSearchParams({ site: String(siteId) });
      for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '' || value === false) continue;
        query.set(
          key,
          value === true ? '1' : Array.isArray(value) ? value.join(',') : String(value),
        );
      }
      const parsed = parseContentQuery(query);
      if (!parsed || (await memberSite(payload, user, parsed.site)) === null) return null;
      return listContent(payload, parsed);
    },

    /** The author and last-editor filter choices of a site (none if the editor has no role). */
    async contentFilters(siteId: number): Promise<ContentFilters> {
      const site = await memberSite(payload, user, siteId);
      if (site === null) throw new Error('Not found');
      return contentFilters(payload, site);
    },

    /** Publish, unpublish, move or delete documents of a site; each one's outcome. */
    async contentAction(
      siteId: number,
      action: ContentAction,
      items: ContentItem[],
      folder: number | null = null,
    ): Promise<ContentActionResult[]> {
      const site = await memberSite(payload, user, siteId);
      if (site === null) throw new Error('Not found');
      const request = parseActionRequest({ site: siteId, action, items, folder });
      if ('error' in request) throw new Error(request.error);
      return runContentAction(payload, user, site, request);
    },

    /** A token that lets the web app show this page's draft; null if the page cannot be read. */
    async previewToken(pageId: number) {
      if (!env.PREVIEW_SECRET) throw new Error('Studio preview is not configured (PREVIEW_SECRET)');
      const issued = await issuePreviewToken(payload, user, pageId, env.PREVIEW_SECRET);
      if (!issued.ok) return null;
      const { ok: _ok, ...token } = issued;
      return token;
    },
  };
}

export type StudioCms = ReturnType<typeof studioAs>;
