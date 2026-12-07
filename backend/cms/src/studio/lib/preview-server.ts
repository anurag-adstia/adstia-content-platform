import 'server-only';

import type { DocTarget } from '@/studio/lib/docRef';
import type { StudioCms } from '@/studio/lib/local';

import { env } from '@/env';
import { previewUrl, type PreviewResult } from '@/studio/lib/preview';

/** A preview address for a page or an author, as the editor `cms` acts for. */
export async function openPreview(cms: StudioCms, target: DocTarget): Promise<PreviewResult> {
  const issued = await cms.previewToken(target);
  if (!issued) return { ok: false, reason: 'not-found' };
  const site = await cms.site(issued.siteId);
  const url = previewUrl({
    webUrl: env.STUDIO_WEB_URL,
    site,
    path: issued.path,
    token: issued.token,
  });
  return url
    ? { ok: true, url, origin: new URL(url).origin, exp: issued.exp }
    : { ok: false, reason: 'no-site' };
}
