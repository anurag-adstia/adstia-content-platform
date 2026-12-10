/**
 * Endpoints for the studio (docs/architecture/studio.md):
 *
 *   GET  /api/studio/schema         the form schema (signed-in users)
 *   POST /api/studio/preview-token  { pageId } → a preview token for a page the user can read
 *   GET  /api/studio/preview-page   ?token=… → that page's latest draft (used by the web app)
 *   GET  /api/studio/site-summary   ?site=<id> → the dashboard's counts (studio-admin.md §4, §11)
 *   GET  /api/studio/content        ?site=<id>&folder=&q=… → the content list (studio-admin.md §12)
 *   GET  /api/studio/content-filters ?site=<id> → the author and last-editor filter choices
 *   POST /api/studio/content-action { site, action, items, folder } → publish/unpublish/move/delete
 *
 * The preview page is read with the access of the user named in the token, checked again on
 * every read: an editor who loses access to the site loses the preview too.
 */
import {
  PREVIEW_TOKEN_SECONDS,
  signPreviewToken,
  verifyPreviewToken,
  previewCollectionOf,
  type PreviewClaims,
  type PreviewCollection,
  type SiteSummary,
  type StudioSchema,
} from '@adstia/sdk';
import type { Endpoint, Payload, PayloadRequest } from 'payload';

import { env } from '../env';
import { buildStudioSchema } from '../lib/studioSchema';
import { contentFilters, listContent, memberSite, parseContentQuery } from '../studio/content';
import { parseActionRequest, runContentAction } from '../studio/contentActions';

const NO_STORE = { 'Cache-Control': 'no-store' };

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id: unknown }).id : value;
  return typeof id === 'number' ? id : null;
};

export type PreviewTokenResult =
  | { ok: true; token: string; exp: number; pageId: number; siteId: number; path: string | null }
  | { ok: false; status: 400 | 404 };

/** A preview token for a page (or an author's page), if `user` may read its draft. */
export async function issuePreviewToken(
  payload: Payload,
  user: NonNullable<PayloadRequest['user']>,
  pageId: unknown,
  secret: string,
  now = Date.now(),
  collection: PreviewCollection = 'pages',
): Promise<PreviewTokenResult> {
  if (typeof pageId !== 'number' || !Number.isSafeInteger(pageId) || pageId <= 0) {
    return { ok: false, status: 400 };
  }
  if (collection !== 'pages' && collection !== 'authors') return { ok: false, status: 400 };
  const page = await payload
    .findByID({
      collection,
      id: pageId,
      draft: true,
      depth: 0,
      overrideAccess: false,
      user,
    })
    .catch(() => null);
  const siteId = idOf(page?.site);
  if (!page || siteId === null) return { ok: false, status: 404 };
  const claims: PreviewClaims = {
    pageId,
    ...(collection === 'authors' ? { collection } : {}),
    siteId,
    userId: user.id as number,
    exp: Math.floor(now / 1000) + PREVIEW_TOKEN_SECONDS,
  };
  return {
    ok: true,
    token: await signPreviewToken(secret, claims),
    exp: claims.exp,
    pageId,
    siteId,
    path: page.path ?? null,
  };
}

/** The latest draft a preview token names, read with its user's current access; else null. */
export async function readPreviewPage(
  payload: Payload,
  token: string | null | undefined,
  secret: string,
  now = Date.now(),
) {
  const verified = await verifyPreviewToken(secret, token, now);
  if (!verified.ok) return null;
  const { pageId, siteId, userId } = verified.claims;
  const collection = previewCollectionOf(verified.claims);
  const user = await payload
    .findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true })
    .catch(() => null);
  if (!user) return null;
  const page = await payload
    .findByID({
      collection,
      id: pageId,
      draft: true,
      depth: 2,
      overrideAccess: false,
      user: { ...user, collection: 'users' },
    })
    .catch(() => null);
  return page && idOf(page.site) === siteId ? page : null;
}

let cachedSchema: StudioSchema | undefined;
export const studioSchema = (payload: Payload) =>
  (cachedSchema ??= buildStudioSchema(payload.config));

/**
 * The dashboard's counts for a site the user has a role on (else null). Every count is read with
 * the user's own access except Users: editors may not list other users, so members with a role
 * on the site are counted by the server.
 */
export async function siteSummary(
  payload: Payload,
  user: NonNullable<PayloadRequest['user']>,
  siteParam: unknown,
): Promise<SiteSummary | null> {
  const site = await memberSite(payload, user, siteParam);
  if (site === null) return null;

  const onSite = { site: { equals: site } };
  const count = async (collection: 'pages' | 'media' | 'folders' | 'authors' | 'redirects') =>
    (await payload.count({ collection, where: onSite, overrideAccess: false, user })).totalDocs;
  const [pages, assets, folders, authors, redirects, users] = await Promise.all([
    count('pages'),
    count('media'),
    count('folders'),
    count('authors'),
    count('redirects'),
    payload
      .count({
        collection: 'users',
        where: { 'sites.site': { equals: site } },
        overrideAccess: true,
      })
      .then((result) => result.totalDocs),
  ]);
  const blocks = Object.keys(studioSchema(payload).blocks).length;
  return { pages, assets, blocks, folders, authors, users, redirects };
}

const notConfigured = () =>
  Response.json({ error: 'Studio preview is not configured (PREVIEW_SECRET)' }, { status: 503 });

export const studioEndpoints: Endpoint[] = [
  {
    path: '/studio/schema',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      return Response.json(studioSchema(req.payload));
    },
  },
  {
    path: '/studio/preview-token',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      if (!env.PREVIEW_SECRET) return notConfigured();
      const body = (await req.json?.().catch(() => null)) as { pageId?: unknown } | null;
      const result = await issuePreviewToken(
        req.payload,
        req.user,
        body?.pageId,
        env.PREVIEW_SECRET,
      );
      if (!result.ok) {
        return Response.json(
          { error: result.status === 400 ? 'pageId must be a page id' : 'Not found' },
          { status: result.status, headers: NO_STORE },
        );
      }
      const { ok: _ok, ...data } = result;
      return Response.json(data, { headers: NO_STORE });
    },
  },
  {
    path: '/studio/preview-page',
    method: 'get',
    handler: async (req) => {
      if (!env.PREVIEW_SECRET) return notConfigured();
      const token = new URL(req.url ?? '', 'http://cms').searchParams.get('token');
      const page = await readPreviewPage(req.payload, token, env.PREVIEW_SECRET);
      if (!page) return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
      return Response.json(page, { headers: NO_STORE });
    },
  },
  {
    path: '/studio/site-summary',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const site = new URL(req.url ?? '', 'http://cms').searchParams.get('site');
      const summary = await siteSummary(req.payload, req.user, site);
      if (!summary)
        return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
      return Response.json(summary, { headers: NO_STORE });
    },
  },
  {
    path: '/studio/content',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const query = parseContentQuery(new URL(req.url ?? '', 'http://cms').searchParams);
      const site = query && (await memberSite(req.payload, req.user, query.site));
      const list = query && site !== null ? await listContent(req.payload, query) : null;
      if (!list) return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
      return Response.json(list, { headers: NO_STORE });
    },
  },
  {
    path: '/studio/content-filters',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const param = new URL(req.url ?? '', 'http://cms').searchParams.get('site');
      const site = await memberSite(req.payload, req.user, param);
      if (site === null) {
        return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
      }
      return Response.json(await contentFilters(req.payload, site), { headers: NO_STORE });
    },
  },
  {
    path: '/studio/content-action',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const body = (await req.json?.().catch(() => null)) as { site?: unknown } | null;
      const site = await memberSite(req.payload, req.user, body?.site);
      if (site === null) {
        return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
      }
      const request = parseActionRequest(body);
      if ('error' in request) {
        return Response.json({ error: request.error }, { status: 400, headers: NO_STORE });
      }
      const results = await runContentAction(req.payload, req.user, site, request);
      return Response.json({ results }, { headers: NO_STORE });
    },
  },
];
