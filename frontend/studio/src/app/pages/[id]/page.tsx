import { notFound, redirect } from 'next/navigation';

import { requireEditor } from '@/lib/cms';

/** The editor's earlier address: on to /sites/<slug>/pages/<id>. */
export default async function OldEditorAddress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,15}$/.test(id)) notFound();
  const { cms } = await requireEditor(`/pages/${id}`);
  const page = await cms.page(Number(id));
  const siteId = typeof page?.site === 'number' ? page.site : null;
  const site = siteId === null ? null : await cms.site(siteId);
  if (!site) notFound();
  redirect(`/sites/${site.slug}/pages/${id}`);
}
