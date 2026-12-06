import { notFound, redirect } from 'next/navigation';

import type { AdminViewServerProps } from 'payload';

import { requireEditor } from '@/studio/lib/cms';
import { editorHref } from '@/studio/lib/content';
import { STUDIO, studioSegments } from '@/studio/lib/route';

/**
 * A page by id alone (/admin/studio/pages/<id>): on to the editor, in its site's Content. Payload's page links
 * arrive here (studio-in-admin.md §3).
 */
export async function PageAddress(props: AdminViewServerProps) {
  const [, id = ''] = studioSegments(props);
  if (!/^[1-9]\d{0,15}$/.test(id)) notFound();
  const { cms } = await requireEditor(`${STUDIO}/pages/${id}`);
  const page = await cms.page(Number(id));
  const siteId = typeof page?.site === 'number' ? page.site : null;
  const site = siteId === null ? null : await cms.site(siteId);
  if (!site) notFound();
  redirect(editorHref(site.slug, id, typeof page?.path === 'string' ? page.path : null));
}
