import type { Activity, Page, Site, User } from '@adstia/types';

import { HttpError, type RequestInit_ } from './http.js';
import { toQueryString } from './query.js';
import type {
  ContentAction,
  ContentActionResult,
  ContentFilters,
  ContentItem,
  ContentList,
  ContentParams,
} from './studioContent.js';
import type { StudioSchema } from './studioSchema.js';

type Request = <T>(path: string, init?: RequestInit_) => Promise<T>;

/** A signed-in editor's Payload session: the JWT and when it expires (Unix seconds). */
export interface StudioSession {
  token: string;
  exp: number;
  user: User;
}

export type LoginResult =
  ({ ok: true } & StudioSession) | { ok: false; status: number; message: string };

/** A row of the "open a page" list. */
export type PageListItem = Pick<
  Page,
  'id' | 'name' | 'path' | 'template' | '_status' | 'updatedAt'
>;

/** The site dashboard's counts (GET /api/studio/site-summary). */
export interface SiteSummary {
  pages: number;
  assets: number;
  blocks: number;
  folders: number;
  authors: number;
  users: number;
  redirects: number;
}

/** One activity log entry, as the dashboard shows it (studio-admin.md §7). */
export type ActivityEntry = Pick<
  Activity,
  | 'id'
  | 'user'
  | 'userName'
  | 'action'
  | 'docCollection'
  | 'docId'
  | 'docName'
  | 'docPath'
  | 'updatedAt'
>;

/** A page's live row, as the editor's status and Info panel read it. */
export type LivePage = Pick<
  Page,
  'id' | '_status' | 'path' | 'publishedAt' | 'firstPublishedAt' | 'createdAt' | 'updatedAt'
>;

/** What POST /api/studio/preview-token returns. */
export interface PreviewTokenResponse {
  token: string;
  exp: number;
  pageId: number;
  siteId: number;
  path: string | null;
}

const NO_STORE: RequestInit_ = { cache: 'no-store' };

const json = (body: unknown): RequestInit_ => ({
  ...NO_STORE,
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** Payload's error text ("The email or password provided is incorrect."), if the body has one. */
const errorMessage = (body: string): string | undefined => {
  try {
    const parsed = JSON.parse(body) as { errors?: { message?: unknown }[] };
    const message = parsed.errors?.[0]?.message;
    return typeof message === 'string' ? message : undefined;
  } catch {
    return undefined;
  }
};

/** A field Payload refused, by its path ("heroSection.heading", "pageSection.0.title"). */
export interface FieldError {
  path: string;
  message: string;
}

export type SaveResult =
  | { ok: true; doc: Page }
  | { ok: false; status: number; message: string; fieldErrors: FieldError[] };

/** Payload's ValidationError body → its message and the fields it names. */
export function saveErrors(body: string): { message: string; fieldErrors: FieldError[] } {
  const fieldErrors: FieldError[] = [];
  let message: string | undefined;
  try {
    const parsed = JSON.parse(body) as {
      errors?: { message?: unknown; data?: { errors?: { path?: unknown; message?: unknown }[] } }[];
    };
    for (const error of parsed.errors ?? []) {
      if (typeof error.message === 'string') message ??= error.message;
      for (const field of error.data?.errors ?? []) {
        if (typeof field.path === 'string' && typeof field.message === 'string') {
          fieldErrors.push({ path: field.path, message: field.message });
        }
      }
    }
  } catch {
    // Not JSON: the generic message below.
  }
  return { message: message ?? 'The change could not be saved.', fieldErrors };
}

const nullOn = async <T>(statuses: number[], read: () => Promise<T>): Promise<T | null> => {
  try {
    return await read();
  } catch (error) {
    if (error instanceof HttpError && statuses.includes(error.status)) return null;
    throw error;
  }
};

/**
 * The studio's calls to the CMS (docs/architecture/studio.md §3.1). Except for `login`, every
 * call needs a client created with the editor's own JWT (`authorization: 'JWT <token>'`), so
 * Payload's access rules decide what the editor can see. Nothing here is cached.
 */
export function createStudioApi(request: Request) {
  return {
    /** Payload's login. A wrong password, or a locked account, is a result, not an error. */
    async login(email: string, password: string): Promise<LoginResult> {
      try {
        const session = await request<StudioSession>('/api/users/login', json({ email, password }));
        return { ok: true, token: session.token, exp: session.exp, user: session.user };
      } catch (error) {
        if (error instanceof HttpError && error.status >= 400 && error.status < 500) {
          return {
            ok: false,
            status: error.status,
            message: errorMessage(error.body) ?? 'The email or password is not correct.',
          };
        }
        throw error;
      }
    },

    /** A new token for the current one (Payload's refresh-token); null once it has expired. */
    async refresh(): Promise<StudioSession | null> {
      const result = await nullOn([401, 403], () =>
        request<{ refreshedToken: string; exp: number; user: User }>(
          '/api/users/refresh-token',
          json({}),
        ),
      );
      return result && { token: result.refreshedToken, exp: result.exp, user: result.user };
    },

    /** Ends the Payload session, so the token stops working before it expires. */
    async logout(): Promise<void> {
      await nullOn([400, 401, 403], () => request('/api/users/logout', json({})));
    },

    /** The signed-in editor, or null when the token is missing, expired or revoked. */
    async me(): Promise<User | null> {
      const result = await nullOn([401, 403], () =>
        request<{ user: User | null }>('/api/users/me', NO_STORE),
      );
      return result?.user ?? null;
    },

    /** The form schema: page fields and every block. */
    schema: () => request<StudioSchema>('/api/studio/schema', NO_STORE),

    /**
     * A page's latest draft, or null when it does not exist or the editor cannot read it. At
     * depth 0 (the default) relationships are ids: the stored shape, which is what the editor
     * edits and sends back.
     */
    page: (id: number, depth = 0) =>
      nullOn([403, 404], () =>
        request<Page>(`/api/pages/${id}?${toQueryString({ draft: 'true', depth })}`, NO_STORE),
      ),

    /**
     * Saves changed top-level fields into the page's draft, as an autosave (Payload keeps one
     * autosave version per draft). Refusals are results, with Payload's field errors.
     */
    async saveDraft(id: number, data: Record<string, unknown>): Promise<SaveResult> {
      try {
        const { doc } = await request<{ doc: Page }>(
          `/api/pages/${id}?${toQueryString({ draft: 'true', autosave: 'true', depth: 0 })}`,
          { ...json(data), method: 'PATCH' },
        );
        return { ok: true, doc };
      } catch (error) {
        if (error instanceof HttpError && error.status >= 400 && error.status < 500) {
          return { ok: false, status: error.status, ...saveErrors(error.body) };
        }
        throw error;
      }
    },

    /**
     * Publishes the page's latest saved draft, or takes the page off the site (`draft`).
     * Payload builds the update on the latest version, so nothing else changes. Refusals
     * (a required field empty) come back with Payload's field errors.
     */
    async setPageStatus(id: number, status: 'published' | 'draft'): Promise<SaveResult> {
      try {
        const { doc } = await request<{ doc: Page }>(
          `/api/pages/${id}?${toQueryString({ depth: 0 })}`,
          { ...json({ _status: status }), method: 'PATCH' },
        );
        return { ok: true, doc };
      } catch (error) {
        if (error instanceof HttpError && error.status >= 400 && error.status < 500) {
          return { ok: false, status: error.status, ...saveErrors(error.body) };
        }
        throw error;
      }
    },

    /** The live page (not its draft): status, address and publishing dates; null if unreadable. */
    livePage: (id: number) =>
      nullOn([403, 404], () =>
        request<LivePage>(
          `/api/pages/${id}?${toQueryString({
            depth: 0,
            select: {
              _status: true,
              path: true,
              publishedAt: true,
              firstPublishedAt: true,
              createdAt: true,
              updatedAt: true,
            },
          })}`,
          NO_STORE,
        ),
      ),

    /**
     * Documents of a collection, for pickers and for naming references: `where` is Payload's
     * query, read with the editor's access. Only `select`ed fields are returned (plus id).
     */
    async findDocuments(
      collection: string,
      options: {
        where?: Record<string, unknown>;
        select?: string[];
        limit?: number;
        sort?: string;
      },
    ): Promise<Record<string, unknown>[]> {
      if (!/^[a-z][a-z0-9-]*$/.test(collection)) throw new Error(`Bad collection "${collection}"`);
      const query = {
        where: options.where,
        select: options.select && Object.fromEntries(options.select.map((key) => [key, true])),
        limit: options.limit ?? 20,
        sort: options.sort,
        depth: 0,
        draft: collection === 'pages' ? 'true' : undefined,
      };
      const { docs } = await request<{ docs: Record<string, unknown>[] }>(
        `/api/${collection}?${toQueryString(query)}`,
        NO_STORE,
      );
      return docs;
    },

    /** The pages the editor can read, most recently changed first. */
    async recentPages(limit = 50): Promise<PageListItem[]> {
      const query = {
        draft: 'true',
        depth: 0,
        limit,
        sort: '-updatedAt',
        select: { name: true, path: true, template: true, _status: true, updatedAt: true },
      };
      const { docs } = await request<{ docs: PageListItem[] }>(
        `/api/pages?${toQueryString(query)}`,
        NO_STORE,
      );
      return docs;
    },

    /** Every site the editor's account can read (the studio keeps those they have a role on). */
    async sites(): Promise<Site[]> {
      const { docs } = await request<{ docs: Site[] }>(
        `/api/sites?${toQueryString({ depth: 0, limit: 500, sort: 'name' })}`,
        NO_STORE,
      );
      return docs;
    },

    /** Creates a document (as a draft if asked); refusals are results with Payload's field errors. */
    async create<T = Record<string, unknown>>(
      collection: string,
      data: Record<string, unknown>,
      { draft = false }: { draft?: boolean } = {},
    ): Promise<
      | { ok: true; doc: T }
      | { ok: false; status: number; message: string; fieldErrors: FieldError[] }
    > {
      if (!/^[a-z][a-z0-9-]*$/.test(collection)) throw new Error(`Bad collection "${collection}"`);
      try {
        // A draft skips the fields required only for publishing: a new page is filled in later.
        const query = draft ? 'depth=0&draft=true' : 'depth=0';
        const { doc } = await request<{ doc: T }>(`/api/${collection}?${query}`, json(data));
        return { ok: true, doc };
      } catch (error) {
        if (error instanceof HttpError && error.status >= 400 && error.status < 500) {
          return { ok: false, status: error.status, ...saveErrors(error.body) };
        }
        throw error;
      }
    },

    /**
     * Uploads a file to the media library of a site, with the user's own access. Refusals (no
     * alt text, a file type the library does not take, no access) come back as results.
     */
    async uploadMedia(
      file: Blob,
      filename: string,
      data: { alt: string; site: number },
    ): Promise<
      | { ok: true; doc: Record<string, unknown> }
      | { ok: false; status: number; message: string; fieldErrors: FieldError[] }
    > {
      const form = new FormData();
      form.append('file', file, filename);
      form.append('_payload', JSON.stringify(data));
      try {
        const { doc } = await request<{ doc: Record<string, unknown> }>('/api/media?depth=0', {
          ...NO_STORE,
          method: 'POST',
          body: form,
        });
        return { ok: true, doc };
      } catch (error) {
        if (error instanceof HttpError && error.status >= 400 && error.status < 500) {
          return { ok: false, status: error.status, ...saveErrors(error.body) };
        }
        throw error;
      }
    },

    /** Saves the signed-in user's studio favourites (only their own: CMS access). */
    async saveFavorites(userId: number, favorites: { sites: number[]; pages: number[] }) {
      await request(`/api/users/${userId}?depth=0`, {
        ...json({ studioFavorites: favorites }),
        method: 'PATCH',
      });
    },

    /** A site (its domains give the preview's address), or null. */
    site: (id: number) =>
      nullOn([403, 404], () =>
        request<Site>(`/api/sites/${id}?${toQueryString({ depth: 0 })}`, NO_STORE),
      ),

    /** The dashboard's counts for a site; null if the editor has no role on it. */
    siteSummary: (siteId: number) =>
      nullOn([404], () =>
        request<SiteSummary>(
          `/api/studio/site-summary?${toQueryString({ site: siteId })}`,
          NO_STORE,
        ),
      ),

    /** A site's latest activity, newest first; only one user's, or one page's, if given. */
    async activity(
      siteId: number,
      { userId, page, limit = 20 }: { userId?: number; page?: number; limit?: number } = {},
    ): Promise<ActivityEntry[]> {
      const where: Record<string, unknown> = { site: { equals: siteId } };
      if (userId !== undefined) where.user = { equals: userId };
      if (page !== undefined) {
        where.docCollection = { equals: 'pages' };
        where.docId = { equals: page };
      }
      const query = {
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
      };
      const { docs } = await request<{ docs: ActivityEntry[] }>(
        `/api/activity?${toQueryString(query)}`,
        NO_STORE,
      );
      return docs;
    },

    /** A screen of the content list (studio-admin.md §12); null if the site or folder is unknown. */
    content: (siteId: number, params: ContentParams = {}) => {
      const query: Record<string, string> = { site: String(siteId) };
      for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '' || value === false) continue;
        query[key] = value === true ? '1' : Array.isArray(value) ? value.join(',') : String(value);
      }
      return nullOn([404], () =>
        request<ContentList>(`/api/studio/content?${new URLSearchParams(query)}`, NO_STORE),
      );
    },

    /** The author and last-editor filter choices of a site. */
    contentFilters: (siteId: number) =>
      request<ContentFilters>(
        `/api/studio/content-filters?${new URLSearchParams({ site: String(siteId) })}`,
        NO_STORE,
      ),

    /** Publish, unpublish, move or delete documents of a site; each one's outcome. */
    async contentAction(
      siteId: number,
      action: ContentAction,
      items: ContentItem[],
      folder: number | null = null,
    ): Promise<ContentActionResult[]> {
      const { results } = await request<{ results: ContentActionResult[] }>(
        '/api/studio/content-action',
        json({ site: siteId, action, items, folder }),
      );
      return results;
    },

    /** A token that lets the web app show this page's draft; null if the page cannot be read. */
    previewToken: (pageId: number) =>
      nullOn([400, 404], () =>
        request<PreviewTokenResponse>('/api/studio/preview-token', json({ pageId })),
      ),
  };
}

export type StudioApi = ReturnType<typeof createStudioApi>;
