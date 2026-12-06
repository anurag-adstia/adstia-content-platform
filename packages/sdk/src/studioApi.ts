import type { Page, Site, User } from '@adstia/types';

import { HttpError, type RequestInit_ } from './http.js';
import { toQueryString } from './query.js';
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
     * A page's latest draft, with relationships one level deep (so the panel can name them), or
     * null when it does not exist or the editor cannot read it.
     */
    page: (id: number) =>
      nullOn([403, 404], () =>
        request<Page>(`/api/pages/${id}?${toQueryString({ draft: 'true', depth: 1 })}`, NO_STORE),
      ),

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

    /** A site (its domains give the preview's address), or null. */
    site: (id: number) =>
      nullOn([403, 404], () =>
        request<Site>(`/api/sites/${id}?${toQueryString({ depth: 0 })}`, NO_STORE),
      ),

    /** A token that lets the web app show this page's draft; null if the page cannot be read. */
    previewToken: (pageId: number) =>
      nullOn([400, 404], () =>
        request<PreviewTokenResponse>('/api/studio/preview-token', json({ pageId })),
      ),
  };
}

export type StudioApi = ReturnType<typeof createStudioApi>;
