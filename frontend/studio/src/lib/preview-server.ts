import 'server-only';

import type { StudioApi } from '@adstia/sdk';

import { getEnv } from '@/env';
import { previewUrl, type PreviewResult } from '@/lib/preview';

/** A preview address for a page, as the editor `cms` acts for. */
export async function openPreview(cms: StudioApi, pageId: number): Promise<PreviewResult> {
  const issued = await cms.previewToken(pageId);
  if (!issued) return { ok: false, reason: 'not-found' };
  const site = await cms.site(issued.siteId);
  const url = previewUrl({
    webUrl: getEnv().WEB_URL,
    site,
    path: issued.path,
    token: issued.token,
  });
  return url
    ? { ok: true, url, origin: new URL(url).origin, exp: issued.exp }
    : { ok: false, reason: 'no-site' };
}
