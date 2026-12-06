import type { StudioApi } from '@adstia/sdk';
import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';

import { Editor } from '@/components/editor/Editor';
import { openPreview } from '@/lib/preview-server';
import { collectReferences } from '@/lib/references';
import { lookupReferences } from '@/lib/references-server';
import { getSchema } from '@/lib/schema-server';
import { requireSite } from '@/lib/site-server';

const pageIdOf = (raw: string) => (/^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null);

/** The draft as stored (depth 0), read once per request (the title needs it too). */
const draftOf = cache((cms: StudioApi, id: number) => cms.page(id));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const pageId = pageIdOf(id);
  if (pageId === null) return { title: 'Page' };
  const { cms } = await requireSite(slug, `/sites/${slug}/pages/${id}`);
  const doc = await draftOf(cms, pageId).catch(() => null);
  return { title: doc?.name ? `${doc.name} · Editor` : `Page ${id}` };
}

export default async function EditPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const pageId = pageIdOf(id);
  if (pageId === null) notFound();
  const { user, cms, site } = await requireSite(slug, `/sites/${slug}/pages/${id}`);
  // The draft as stored (depth 0): what the editor changes and saves back.
  const [doc, schema] = await Promise.all([draftOf(cms, pageId), getSchema(cms)]);
  if (!doc) notFound();
  // A page of another site: its own address (the old one may still be bookmarked).
  if (doc.site !== site.id) redirect(`/pages/${pageId}`);
  const values = doc as unknown as Record<string, unknown>;
  const [preview, references, live] = await Promise.all([
    openPreview(cms, pageId),
    lookupReferences(cms, schema, collectReferences(schema, values)),
    // The live row: the draft above may be ahead of it (studio-admin.md §13).
    cms.livePage(pageId),
  ]);
  return (
    <Editor
      pageId={pageId}
      site={{ id: site.id, slug: site.slug, name: site.name, domain: site.domain }}
      doc={values}
      live={{ status: String(live?._status ?? 'draft'), path: live?.path ?? null }}
      schema={schema}
      preview={preview}
      references={references}
      user={{ email: user.email, name: user.name }}
    />
  );
}
