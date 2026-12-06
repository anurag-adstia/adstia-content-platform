import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { Editor } from '@/components/editor/Editor';
import { openPreview } from '@/lib/preview-server';
import { collectReferences } from '@/lib/references';
import { lookupReferences } from '@/lib/references-server';
import { getSchema } from '@/lib/schema-server';
import { requireSite } from '@/lib/site-server';

const pageIdOf = (raw: string) => (/^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return { title: `Page ${id}` };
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
  const [doc, schema] = await Promise.all([cms.page(pageId), getSchema(cms)]);
  if (!doc) notFound();
  // A page of another site: its own address (the old one may still be bookmarked).
  if (doc.site !== site.id) redirect(`/pages/${pageId}`);
  const values = doc as unknown as Record<string, unknown>;
  const [preview, references] = await Promise.all([
    openPreview(cms, pageId),
    lookupReferences(cms, schema, collectReferences(schema, values)),
  ]);
  return (
    <Editor
      pageId={pageId}
      site={{ slug: site.slug, name: site.name }}
      doc={values}
      schema={schema}
      preview={preview}
      references={references}
      user={{ email: user.email, name: user.name }}
    />
  );
}
