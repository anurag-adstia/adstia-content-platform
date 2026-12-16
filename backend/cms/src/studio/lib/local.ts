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
import { allSites } from '@/lib/siteList';
import { issuePreviewToken, siteSummary, studioSchema } from '@/endpoints/studio';
import { contentFilters, listContent, memberSite, parseContentQuery } from '@/studio/content';
import { refOf, type DocRef, type DocTarget } from '@/studio/lib/docRef';
import type { SavedSectionRow } from '@/studio/lib/saved';
import { checkFacts } from '@/studio/lib/checkFacts';
import { pageChecks, scanPage, type PageCheck } from '@/studio/lib/checklist';
import { isSuperAdminUser, sitesWithRole } from '@/access/roles';
import type { Member, RedirectRow, SiteRecord } from '@/studio/lib/settings';
import { parseActionRequest, runContentAction } from '@/studio/contentActions';
import {
  ASSET_FIELDS,
  ASSETS_PAGE_SIZE,
  assetRowOf,
  assetsWhere,
  type AssetQuery,
  type AssetRow,
} from '@/studio/lib/assets';
import {
  canEdit,
  cancelSchedule,
  checkLock,
  holdsLock,
  listVersions,
  openLock,
  releaseLock,
  schedule,
  relock,
  takeLock,
  upcoming,
  versionData,
  type LockResult,
} from '@/studio/lib/publishing';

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
  // One membership check per site per request: several calls on one page ask about the same site.
  const memberships = new Map<string, ReturnType<typeof memberSite>>();
  const member = (site: Parameters<typeof memberSite>[2]) => {
    const key = String(site);
    let found = memberships.get(key);
    if (!found) {
      found = memberSite(payload, user, site);
      memberships.set(key, found);
      found.catch(() => memberships.delete(key));
    }
    return found;
  };
  // The generated collection types are wider than what a slug from the schema needs here.
  const collectionOf = (slug: string) => {
    if (!SLUG.test(slug)) throw new Error(`Bad collection "${slug}"`);
    return slug as 'pages';
  };

  /** Whether the editor may read the document's draft (locks are only taken on ones they can). */
  const canRead = async ({ collection, id }: DocRef) =>
    Boolean(
      await payload
        .findByID({ collection, id, draft: true, depth: 0, select: {}, ...as })
        .catch(() => null),
    );

  /**
   * A save that went through dropped the document's locks: the editor's is taken again, unless
   * someone took the page over while it ran (relock).
   */
  const locked = async <T extends { ok: boolean }>(ref: DocRef, write: () => Promise<T>) => {
    const result = await write();
    if (result.ok) await relock(payload, user, ref);
    return result;
  };

  /** Writes the document (as the editor, refused while someone else holds its lock). */
  const update = (ref: DocRef, data: Record<string, unknown>, draft: boolean, autosave = false) =>
    locked(ref, () =>
      refusable(
        async () =>
          (await payload.update({
            collection: ref.collection,
            id: ref.id,
            data,
            draft,
            autosave,
            depth: 0,
            overrideLock: false,
            ...as,
          })) as unknown as Page,
      ),
    );

  return {
    /** The signed-in editor. */
    me: async (): Promise<User> => user as unknown as User,

    /** The form schema: page fields and every block. */
    schema: async (): Promise<StudioSchema> => studioSchema(payload),

    /**
     * A page's (or an author's: `DocRef`) latest draft at `depth` (0: relationships are ids), or
     * null if unreadable.
     */
    page: (target: DocTarget, depth = 0) => {
      const { collection, id } = refOf(target);
      return nullOn(
        [403, 404],
        async () =>
          (await payload.findByID({
            collection,
            id,
            draft: true,
            depth,
            ...as,
          })) as unknown as Page,
      );
    },

    /**
     * The pre-publish checklist (studio-admin.md §32) of a page's or author's latest draft:
     * what to fix before it goes live. Null if the document cannot be read.
     */
    async pageChecks(target: DocTarget): Promise<PageCheck[] | null> {
      const ref = refOf(target);
      if (ref.collection !== 'pages' && ref.collection !== 'authors') return [];
      const doc = (await nullOn([403, 404], () =>
        payload.findByID({ collection: ref.collection, id: ref.id, draft: true, depth: 0, ...as }),
      )) as Record<string, unknown> | null;
      if (!doc) return null;
      const siteId = typeof doc.site === 'number' ? doc.site : null;
      const [schema, site] = await Promise.all([
        studioSchema(payload),
        siteId
          ? payload
              .findByID({
                collection: 'sites',
                id: siteId,
                depth: 0,
                select: { domains: true },
                ...as,
              })
              .catch(() => null)
          : null,
      ]);
      const domains = ((site as Site | null)?.domains ?? []).map((row) => row.domain);
      const fields = ref.collection === 'authors' ? schema.authors : schema.pages;
      const scan = scanPage(schema, fields, doc, domains);
      const facts = await checkFacts(
        payload,
        as,
        { id: ref.id, collection: ref.collection, site: siteId, doc },
        scan.refs,
      );
      return pageChecks(schema, fields, doc, scan, facts);
    },

    /**
     * Saves changed top-level fields into the document's draft, as an autosave. Refused (423)
     * while another user holds its lock; Payload drops the lock on save, so it is taken again.
     */
    saveDraft: (
      target: DocTarget,
      data: Record<string, unknown>,
      { autosave = true }: { autosave?: boolean } = {},
    ): Promise<SaveResult> => update(refOf(target), data, true, autosave),

    /** Publishes the document's latest saved draft, or takes it off the site. */
    setPageStatus: (target: DocTarget, status: 'published' | 'draft'): Promise<SaveResult> =>
      update(refOf(target), { _status: status }, false),

    /**
     * Makes a version the document's current draft (a saved draft, not an autosave): the live
     * one stays as it is until someone publishes. Only fields an editor may change are copied.
     */
    async restoreVersion(
      target: DocTarget,
      versionId: number,
      keys: Iterable<string>,
    ): Promise<SaveResult | null> {
      const ref = refOf(target);
      const data = await versionData(payload, user, ref, versionId, keys);
      if (!data) return null;
      return update(ref, data, true);
    },

    /** The document's versions, newest first. */
    versions: (target: DocTarget) => listVersions(payload, user, refOf(target)),

    /**
     * Opening the document: the lock, unless another editor holds it. Someone who may only read
     * it (a reviewer) takes no lock: they are told who is editing, nothing more.
     */
    openLock: async (target: DocTarget): Promise<LockResult | null> => {
      const ref = refOf(target);
      if (!(await canRead(ref))) return null;
      return (await canEdit(payload, user, ref))
        ? openLock(payload, user, ref)
        : checkLock(payload, user, ref);
    },
    /** Take over: the lock, from whoever holds it; only for someone who may save the document. */
    takeLock: async (target: DocTarget): Promise<boolean> => {
      if (!(await canEdit(payload, user, refOf(target)))) return false;
      await takeLock(payload, user, refOf(target));
      return true;
    },
    /** Whether someone else holds the lock: only on a document the editor may read. */
    checkLock: async (target: DocTarget): Promise<LockResult> =>
      (await canRead(refOf(target))) ? checkLock(payload, user, refOf(target)) : { ok: true },
    releaseLock: (target: DocTarget) => releaseLock(payload, user, refOf(target)),

    upcoming: (target: DocTarget) => upcoming(payload, user, refOf(target)),
    schedule: (target: DocTarget, type: 'publish' | 'unpublish', at: Date) =>
      schedule(payload, user, refOf(target), type, at),
    cancelSchedule: (target: DocTarget, jobId: number) =>
      cancelSchedule(payload, user, refOf(target), jobId),

    /** The live document (not its draft): status, address and publishing dates; null if unreadable. */
    livePage: (target: DocTarget) =>
      nullOn([403, 404], async () => {
        const { collection, id } = refOf(target);
        const page = await payload.findByID({
          collection,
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
        /** Read the latest versions (drafts). Default: for pages only. */
        draft?: boolean;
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
        draft: options.draft ?? slug === 'pages',
        ...as,
      });
      return docs as unknown as Record<string, unknown>[];
    },

    /** Settings (§8): the site record, as the editor's access reads it. */
    async siteRecord(siteId: number): Promise<SiteRecord | null> {
      const site = await nullOn([403, 404], () =>
        payload.findByID({ collection: 'sites', id: siteId, depth: 0, ...as }),
      );
      if (!site) return null;
      return {
        id: Number(site.id),
        name: String(site.name),
        slug: String(site.slug),
        status: site.status === 'inactive' ? 'inactive' : 'active',
        domains: (site.domains ?? []).map((row) => String(row.domain)),
      };
    },

    /** Settings → General: Payload's field access decides what may change (name, or all). */
    updateSite: (
      siteId: number,
      data: Partial<Omit<SiteRecord, 'id' | 'domains'>> & {
        domains?: string[];
      },
    ) =>
      refusable(async () => {
        const { domains, ...rest } = data;
        return (await payload.update({
          collection: 'sites',
          id: siteId,
          data: {
            ...rest,
            ...(domains ? { domains: domains.map((domain) => ({ domain })) } : {}),
          } as never,
          depth: 0,
          ...as,
        })) as unknown as Site;
      }),

    /**
     * Settings → Members: users with a role on the site. Editors may not list users (Users
     * access), so the server reads them, for the site's admins and super-admins only.
     */
    async members(siteId: number): Promise<Member[] | null> {
      const record = user as unknown as Pick<User, 'role' | 'sites'>;
      const isAdmin =
        record.role === 'super-admin' ||
        (record.sites ?? []).some(
          (entry) =>
            entry.role === 'site-admin' &&
            Number(typeof entry.site === 'object' ? entry.site?.id : entry.site) === siteId,
        );
      if (!isAdmin) return null;
      const { docs } = await payload.find({
        collection: 'users',
        where: { 'sites.site': { equals: siteId } },
        depth: 0,
        limit: 500,
        sort: 'email',
        overrideAccess: true,
      });
      return docs.map((member) => {
        const entry = (member.sites ?? []).find(
          (row) => Number(typeof row.site === 'object' ? row.site?.id : row.site) === siteId,
        );
        return {
          id: Number(member.id),
          name: member.name ?? null,
          email: String(member.email),
          role: (entry?.role ?? 'editor') as Member['role'],
        };
      });
    },

    /** Settings → Redirects: the site's redirects, newest first. */
    async redirects(siteId: number): Promise<RedirectRow[]> {
      const { docs } = await payload.find({
        collection: 'redirects',
        where: { site: { equals: siteId } },
        depth: 0,
        limit: 2000,
        sort: '-updatedAt',
        ...as,
      });
      return docs.map((row) => ({
        id: Number(row.id),
        from: String(row.from),
        to: String(row.to),
        type: String(row.type ?? '301'),
        source: row.source ?? null,
      }));
    },

    /**
     * Settings → Navigation & tracking: the site's settings document (one per site), made as a
     * draft the first time; null if the editor may not read or make it.
     */
    async siteSettingsId(siteId: number): Promise<number | null> {
      const { docs } = await payload.find({
        collection: 'site-settings',
        where: { site: { equals: siteId } },
        depth: 0,
        limit: 1,
        draft: true,
        select: {},
        ...as,
      });
      if (docs[0]) return Number(docs[0].id);
      const made = await nullOn([400, 403], () =>
        payload.create({
          collection: 'site-settings',
          data: { site: siteId } as never,
          draft: true,
          depth: 0,
          ...as,
        }),
      );
      return made ? Number(made.id) : null;
    },

    /** Every site the editor's account can read. */
    /** The sites the user has a role on (super-admins: all), from the shared cache. */
    async sites(): Promise<Site[]> {
      const sites = await allSites(payload);
      if (isSuperAdminUser(user)) return sites;
      const own = new Set(sitesWithRole(user).map(String));
      return sites.filter((site) => own.has(String(site.id)));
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

    /**
     * A copy of a document's latest version (its draft, if it has one), with `data` on top;
     * the fields' own `beforeDuplicate` hooks reset what a copy must not keep (path, legacy ID,
     * publish dates). Pages are copied as drafts. Refusals are results.
     */
    duplicate: <T = Record<string, unknown>>(
      collection: 'pages' | 'folders',
      id: number,
      data: Record<string, unknown>,
    ): Promise<{ ok: true; doc: T } | Refusal> =>
      refusable(
        async () =>
          (await payload.duplicate({
            collection: collection === 'pages' ? 'pages' : 'folders',
            id,
            // The original's status would come along: a copy of a published page must not go
            // live at its new address before anyone has looked at it.
            data: (collection === 'pages' ? { ...data, _status: 'draft' } : data) as never,
            ...(collection === 'pages' ? { draft: true } : {}),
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
    /**
     * Members of each site, counted as the dashboard counts them (users with a role on it). Only
     * for sites the caller lists after narrowing to the user's own (editors may not list users).
     */
    async memberCounts(siteIds: number[]): Promise<Map<number, number>> {
      const counts = await Promise.all(
        siteIds.map(async (id) => {
          const { totalDocs } = await payload.count({
            collection: 'users',
            where: { 'sites.site': { equals: id } },
            overrideAccess: true,
          });
          return [id, totalDocs] as const;
        }),
      );
      return new Map(counts);
    },

    siteSummary: (siteId: number): Promise<SiteSummary | null> =>
      siteSummary(payload, user, siteId),

    /** A site's latest activity, newest first; only one user's, or one page's, if given. */
    async activity(
      siteId: number,
      { userId, page, limit = 20 }: { userId?: number; page?: DocTarget; limit?: number } = {},
    ): Promise<ActivityEntry[]> {
      const where: Where = { site: { equals: siteId } };
      if (userId !== undefined) where.user = { equals: userId };
      if (page !== undefined) {
        const ref = refOf(page);
        where.docCollection = { equals: ref.collection };
        where.docId = { equals: ref.id };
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
      if (!parsed || (await member(parsed.site)) === null) return null;
      return listContent(payload, parsed);
    },

    /** The author and last-editor filter choices of a site (none if the editor has no role). */
    async contentFilters(siteId: number): Promise<ContentFilters> {
      const site = await member(siteId);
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
      const site = await member(siteId);
      if (site === null) throw new Error('Not found');
      const request = parseActionRequest({ site: siteId, action, items, folder });
      if ('error' in request) throw new Error(request.error);
      return runContentAction(payload, user, site, request);
    },

    /** A screen of a site's media library (newest first); null if the editor has no role on it. */
    async assets(
      siteId: number,
      query: AssetQuery,
      offset = 0,
    ): Promise<{ assets: AssetRow[]; total: number } | null> {
      if ((await member(siteId)) === null) return null;
      const { docs, totalDocs } = await payload.find({
        collection: 'media',
        where: assetsWhere(siteId, query) as Where,
        sort: '-createdAt',
        limit: ASSETS_PAGE_SIZE,
        page: Math.floor(offset / ASSETS_PAGE_SIZE) + 1,
        select: Object.fromEntries(ASSET_FIELDS.map((key) => [key, true])),
        depth: 0,
        ...as,
      });
      return {
        assets: docs.map((doc) => assetRowOf(doc as unknown as Record<string, unknown>)),
        total: totalDocs,
      };
    },

    /** Changes a file's alt text and title; refusals are results. */
    updateAsset: (id: number, data: { alt: string; title: string | null }) =>
      refusable(async () =>
        assetRowOf(
          (await payload.update({
            collection: 'media',
            id,
            data,
            depth: 0,
            ...as,
          })) as unknown as Record<string, unknown>,
        ),
      ),

    /**
     * The site's pages (latest drafts, whole) for the Block library's usage counts; null if the
     * editor has no role on the site.
     */
    async sitePagesForBlocks(siteId: number): Promise<Record<string, unknown>[] | null> {
      if ((await member(siteId)) === null) return null;
      // Every page of the site, latest drafts included, to count where each block is used.
      // Any member of the site may read all of its pages (Pages read access: signed in, limited
      // to their sites, which memberSite just checked), so Payload's per-row access check adds
      // nothing here but cost: with it, 108 pages took 20 s; without, under 1 s.
      const { docs } = await payload.find({
        collection: 'pages',
        where: { site: { equals: siteId } },
        draft: true,
        depth: 0,
        pagination: false,
        user,
        overrideAccess: true,
      });
      return docs as unknown as Record<string, unknown>[];
    },

    /**
     * The site's saved sections, newest first, without their data (studio-admin.md §19.2);
     * null if the editor has no role on the site.
     */
    async savedSections(siteId: number): Promise<SavedSectionRow[] | null> {
      if ((await member(siteId)) === null) return null;
      const { docs } = await payload.find({
        collection: 'saved-sections',
        where: { site: { equals: siteId } },
        select: {
          name: true,
          kind: true,
          blockType: true,
          listShape: true,
          listLabel: true,
          summary: true,
          savedBy: true,
          updatedAt: true,
        },
        sort: '-updatedAt',
        depth: 1,
        pagination: false,
        ...as,
      });
      const admin =
        isSuperAdminUser(user) ||
        sitesWithRole(user, ['site-admin']).some((id) => Number(id) === siteId);
      return docs.map((doc) => {
        const by = doc.savedBy as { id?: number; name?: string | null; email?: string } | null;
        return {
          id: doc.id,
          name: doc.name,
          kind: doc.kind,
          blockType: doc.blockType ?? null,
          listShape: doc.listShape ?? null,
          listLabel: doc.listLabel ?? null,
          summary: doc.summary ?? '',
          savedBy: by ? by.name || by.email || null : null,
          updatedAt: doc.updatedAt,
          canDelete: admin || (by?.id !== undefined && by.id === user.id),
        };
      });
    },

    /** A saved section's data (to insert it), or null when it cannot be read. */
    savedSectionData: (id: number) =>
      nullOn([403, 404], async () => {
        const doc = await payload.findByID({
          collection: 'saved-sections',
          id,
          select: { kind: true, listShape: true, listLabel: true, data: true },
          depth: 0,
          ...as,
        });
        return doc as unknown as {
          kind: 'block' | 'row';
          listShape: string | null;
          listLabel: string | null;
          data: unknown;
        };
      }),

    /** Saves a block or row under a name; refusals are results. */
    saveSection: (siteId: number, data: Record<string, unknown>) =>
      refusable(
        async () =>
          (await payload.create({
            collection: 'saved-sections',
            data: { ...data, site: siteId } as never,
            depth: 0,
            ...as,
          })) as unknown as { id: number },
      ),

    /**
     * Rename (studio-admin.md §29): a page's, author's or folder's name and slug. A page or an
     * author is written to its draft when `draft`; refused (423) while someone else has it open.
     * No lock is taken.
     */
    renameDocument: (
      collection: 'pages' | 'authors' | 'folders',
      id: number,
      data: { name: string; slug: string },
      draft: boolean,
    ) =>
      refusable(async () => {
        // The save drops the document's locks: one the renamer held (the page open in another
        // tab) is taken again, as after any of their saves.
        const ref = collection === 'folders' ? null : { collection, id };
        const held = ref ? await holdsLock(payload, user, ref) : false;
        const doc = (await payload.update({
          collection,
          id,
          data: data as never,
          draft: collection !== 'folders' && draft,
          depth: 0,
          overrideLock: false,
          ...as,
        })) as unknown as { id: number; path?: string | null };
        if (ref && held) await relock(payload, user, ref);
        return doc;
      }),

    renameSection: (id: number, name: string) =>
      refusable(
        async () =>
          (await payload.update({
            collection: 'saved-sections',
            id,
            data: { name },
            depth: 0,
            ...as,
          })) as unknown as { id: number },
      ),

    deleteSection: (id: number) =>
      refusable(
        async () =>
          (await payload.delete({
            collection: 'saved-sections',
            id,
            depth: 0,
            ...as,
          })) as unknown as {
            id: number;
          },
      ),

    /** Saves an AI topic guide (studio-ai-knowledge.md §3.2): new without `id`; refusals are results. */
    saveAiGuide: (siteId: number, id: number | null, data: Record<string, unknown>) =>
      refusable(async () =>
        id
          ? ((await payload.update({
              collection: 'ai-guides',
              id,
              data: data as never,
              depth: 0,
              ...as,
            })) as unknown as { id: number })
          : ((await payload.create({
              collection: 'ai-guides',
              data: { ...data, site: siteId } as never,
              depth: 0,
              ...as,
            })) as unknown as { id: number }),
      ),

    deleteAiGuide: (id: number) =>
      refusable(
        async () =>
          (await payload.delete({
            collection: 'ai-guides',
            id,
            depth: 0,
            ...as,
          })) as unknown as { id: number },
      ),

    deleteAiDocument: (id: number) =>
      refusable(
        async () =>
          (await payload.delete({
            collection: 'ai-documents',
            id,
            depth: 0,
            ...as,
          })) as unknown as { id: number },
      ),

    /** A token that lets the web app show this page's draft; null if the page cannot be read. */
    async previewToken(target: DocTarget) {
      if (!env.PREVIEW_SECRET) throw new Error('Studio preview is not configured (PREVIEW_SECRET)');
      const { collection, id } = refOf(target);
      // Pages and authors have pages on the site; the site settings do not.
      if (collection !== 'pages' && collection !== 'authors') return null;
      const issued = await issuePreviewToken(
        payload,
        user,
        id,
        env.PREVIEW_SECRET,
        Date.now(),
        collection,
      );
      if (!issued.ok) return null;
      const { ok: _ok, ...token } = issued;
      return token;
    },
  };
}

export type StudioCms = ReturnType<typeof studioAs>;
