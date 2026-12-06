/**
 * Endpoints for the studio (docs/architecture/studio.md):
 *
 *   GET  /api/studio/schema         the form schema (signed-in users)
 *   POST /api/studio/preview-token  { pageId } → a preview token for a page the user can read
 *   GET  /api/studio/preview-page   ?token=… → that page's latest draft (used by the web app)
 *
 * The preview page is read with the access of the user named in the token, checked again on
 * every read: an editor who loses access to the site loses the preview too.
 */
import {
  PREVIEW_TOKEN_SECONDS,
  signPreviewToken,
  verifyPreviewToken,
  type PreviewClaims,
  type StudioSchema,
} from '@adstia/sdk';
import type { Endpoint, Payload, PayloadRequest } from 'payload';

import { env } from '../env';
import { buildStudioSchema } from '../lib/studioSchema';

const NO_STORE = { 'Cache-Control': 'no-store' };

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id: unknown }).id : value;
  return typeof id === 'number' ? id : null;
};

export type PreviewTokenResult =
  | { ok: true; token: string; exp: number; pageId: number; siteId: number; path: string | null }
  | { ok: false; status: 400 | 404 };

/** A preview token for a page, if `user` may read its draft. */
export async function issuePreviewToken(
  payload: Payload,
  user: NonNullable<PayloadRequest['user']>,
  pageId: unknown,
  secret: string,
  now = Date.now(),
): Promise<PreviewTokenResult> {
  if (typeof pageId !== 'number' || !Number.isSafeInteger(pageId) || pageId <= 0) {
    return { ok: false, status: 400 };
  }
  const page = await payload
    .findByID({
      collection: 'pages',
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
  const user = await payload
    .findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true })
    .catch(() => null);
  if (!user) return null;
  const page = await payload
    .findByID({
      collection: 'pages',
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

const notConfigured = () =>
  Response.json({ error: 'Studio preview is not configured (PREVIEW_SECRET)' }, { status: 503 });

export const studioEndpoints: Endpoint[] = [
  {
    path: '/studio/schema',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      cachedSchema ??= buildStudioSchema(req.payload.config);
      return Response.json(cachedSchema);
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
];
