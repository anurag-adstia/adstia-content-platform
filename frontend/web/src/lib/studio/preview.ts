import 'server-only';

import {
  PREVIEW_PARAM,
  verifyPreviewToken,
  type PreviewClaims,
  type PreviewCollection,
} from '@adstia/sdk';
import { cache } from 'react';

import { getCms } from '@/cms/client';
import { requireSite } from '@/cms/site';
import { getEnv } from '@/env';
import type { PageMatch } from '@/cms';

export { STUDIO_PREVIEW_HEADER } from './constants';

export type Preview = { token: string; claims: PreviewClaims };

/**
 * The studio preview this request asks for (`?studio-preview=<token>`), if its token is valid
 * and names the site of this host; otherwise null and the page renders as published. Verified
 * here first, so junk tokens never reach the CMS. Per request (React cache).
 */
export const getPreview = async (
  query: Record<string, string | string[] | undefined>,
): Promise<Preview | null> => {
  const raw = query[PREVIEW_PARAM];
  return verifiedPreview(Array.isArray(raw) ? raw[0] : raw);
};

// Keyed by the token string: React's cache compares arguments by identity.
const verifiedPreview = cache(async (token: string | undefined): Promise<Preview | null> => {
  const secret = getEnv().PREVIEW_SECRET;
  if (!token || !secret) return null;
  const verified = await verifyPreviewToken(secret, token);
  if (!verified.ok) return null;
  const site = await requireSite();
  return verified.claims.siteId === site.id ? { token, claims: verified.claims } : null;
});

/**
 * The draft a preview shows (never cached), or null when the CMS refuses it: the token's page,
 * or its author's page (the claims, verified above, say which).
 */
export const getPreviewPage = cache(
  async (token: string, collection: PreviewCollection = 'pages'): Promise<PageMatch | null> =>
    getCms().content.previewPage(token, collection),
);
