import 'server-only';

import { joinPath, normalizeSegment, validateSlug } from '@/lib/paths';
import type { StudioCms } from '@/studio/lib/local';

/**
 * The slug typed in New page (blank or with AI): null when left empty, so the path hook makes it
 * from the name (hooks/paths.ts). Refused like the editor's slug field: one URL segment.
 */
export function typedSlug(
  value: unknown,
): { ok: true; slug: string | null } | { ok: false; message: string } {
  const slug = normalizeSegment(value);
  const valid = validateSlug(slug);
  return valid === true ? { ok: true, slug } : { ok: false, message: valid };
}

/**
 * Whether the address a typed slug gives in `folder` is taken on the site: checked before AI
 * writes a page, so a clash is said at once instead of after the writing. The path hook still
 * checks again when the page is created.
 */
export async function slugAddressTaken(
  cms: StudioCms,
  siteId: number,
  folder: number | null,
  slug: string,
): Promise<string | null> {
  let folderPath: string | null = null;
  if (folder !== null) {
    const [found] = await cms.findDocuments('folders', {
      where: { and: [{ id: { equals: folder } }, { site: { equals: siteId } }] },
      select: ['path'],
      limit: 1,
    });
    folderPath = typeof found?.path === 'string' ? found.path : null;
  }
  const path = joinPath(folderPath, slug);
  const [page] = await cms.findDocuments('pages', {
    where: { and: [{ site: { equals: siteId } }, { path: { equals: path } }] },
    select: ['id'],
    limit: 1,
  });
  return page ? `${path} is already the address of another page. Pick another slug.` : null;
}
