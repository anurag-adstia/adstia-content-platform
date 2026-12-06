import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Editor } from '@/components/editor/Editor';
import { requireEditor } from '@/lib/cms';
import { openPreview } from '@/lib/preview-server';
import { collectReferences } from '@/lib/references';
import { lookupReferences } from '@/lib/references-server';
import { getSchema } from '@/lib/schema-server';

const pageIdOf = (raw: string) => (/^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return { title: `Page ${id}` };
}

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pageId = pageIdOf(id);
  if (pageId === null) notFound();
  const { user, cms } = await requireEditor(`/pages/${id}`);
  // The draft as stored (depth 0): what the editor changes and saves back.
  const [doc, schema] = await Promise.all([cms.page(pageId), getSchema(cms)]);
  if (!doc) notFound();
  const values = doc as unknown as Record<string, unknown>;
  const [preview, references] = await Promise.all([
    openPreview(cms, pageId),
    lookupReferences(cms, schema, collectReferences(schema, values)),
  ]);
  return (
    <Editor
      pageId={pageId}
      doc={values}
      schema={schema}
      preview={preview}
      references={references}
      user={{ email: user.email, name: user.name }}
    />
  );
}
