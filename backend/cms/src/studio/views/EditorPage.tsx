import type { StudioCms } from '@/studio/lib/local';
import type { AdminViewServerProps } from 'payload';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { StudioRoot } from '@/studio/components/StudioRoot';
import { Editor } from '@/studio/components/editor/Editor';
import { openPreview } from '@/studio/lib/preview-server';
import { collectReferences } from '@/studio/lib/references';
import { lookupReferences } from '@/studio/lib/references-server';
import { getSchema } from '@/studio/lib/schema-server';
import { requireSite } from '@/studio/lib/site-server';
import { STUDIO, studioSegments } from '@/studio/lib/route';

const pageIdOf = (raw: string) => (/^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null);

/** The draft as stored (depth 0), read once per request (the title needs it too). */
const draftOf = cache((cms: StudioCms, id: number) => cms.page(id));

export async function EditorPage(props: AdminViewServerProps) {
  const [, slug = '', , id = ''] = studioSegments(props);
  const pageId = pageIdOf(id);
  if (!slug || pageId === null) notFound();
  const { user, cms, site } = await requireSite(slug, `${STUDIO}/sites/${slug}/pages/${id}`);
  // The draft as stored (depth 0): what the editor changes and saves back.
  const [doc, schema] = await Promise.all([draftOf(cms, pageId), getSchema(cms)]);
  if (!doc) notFound();
  // A page of another site: its own address (the old one may still be bookmarked).
  if (doc.site !== site.id) redirect(`${STUDIO}/pages/${pageId}`);
  const values = doc as unknown as Record<string, unknown>;
  const [preview, references, live] = await Promise.all([
    openPreview(cms, pageId),
    lookupReferences(cms, schema, collectReferences(schema, values)),
    // The live row: the draft above may be ahead of it (studio-admin.md §13).
    cms.livePage(pageId),
  ]);
  return (
    <StudioRoot>
      <DocumentTitle title={doc.name ? `${String(doc.name)} · Editor` : `Page ${id}`} />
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
    </StudioRoot>
  );
}
