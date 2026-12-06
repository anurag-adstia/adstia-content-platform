import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Editor } from '@/components/editor/Editor';
import { requireEditor } from '@/lib/cms';
import { openPreview } from '@/lib/preview-server';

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
  const [doc, schema] = await Promise.all([cms.page(pageId), cms.schema()]);
  if (!doc) notFound();
  const preview = await openPreview(cms, pageId);
  return (
    <Editor
      pageId={pageId}
      doc={doc as unknown as Record<string, unknown>}
      schema={schema}
      preview={preview}
      user={{ email: user.email, name: user.name }}
    />
  );
}
