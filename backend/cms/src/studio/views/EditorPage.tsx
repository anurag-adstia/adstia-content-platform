import type { StudioCms } from '@/studio/lib/local';
import type { AdminViewServerProps } from 'payload';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { Editor } from '@/studio/components/editor/Editor';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { AUTHORS_FOLDER_PATH, editorHref, folderOfPath, folderPathOf } from '@/studio/lib/content';
import { schemaFor, type EditedCollection } from '@/studio/lib/docRef';
import { openPreview } from '@/studio/lib/preview-server';
import { collectReferences } from '@/studio/lib/references';
import { lookupReferences } from '@/studio/lib/references-server';
import { getSchema } from '@/studio/lib/schema-server';
import { sitePageTypes, typeById, withAllowedSections } from '@/studio/lib/pageTypes';
import { requireSite } from '@/studio/lib/site-server';
import { lockAdminOnly } from '@/studio/lib/adminOnly';
import { mayOpenSettings } from '@/studio/lib/settings';
import { attachmentsEnabled } from '@/studio/lib/ai/attachments-server';
import { aiEnabled } from '@/studio/lib/ai/provider';
import { STUDIO, studioSegments } from '@/studio/lib/route';

export const pageIdOf = (raw: string | undefined) =>
  raw && /^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null;

/** The draft as stored (depth 0), read once per request (the title needs it too). */
const draftOf = cache((cms: StudioCms, collection: EditedCollection, id: number) =>
  cms.page({ collection, id }),
);

/**
 * The editor, inside Content (studio-editor-in-content.md §3):
 * `…/sites/<site>/content/<folder path>/~/<id>`. ContentPage hands over the segments around `~`.
 * A folder that is not the page's own (the page moved, or a link without it) redirects.
 */
export async function EditorInContent({
  slug,
  folderSegments,
  rest,
}: {
  slug: string;
  folderSegments: string[];
  rest: string[];
}) {
  const pageId = rest.length === 1 ? pageIdOf(rest[0]) : null;
  const folderPath = folderPathOf(folderSegments.length ? folderSegments : undefined);
  if (pageId === null || folderPath === undefined) notFound();
  const here = `${STUDIO}/sites/${slug}/content${folderPath ?? ''}/~/${pageId}`;
  const { user, cms, site } = await requireSite(slug, here);
  // The Authors folder holds authors (§7); every other folder, pages.
  const collection: EditedCollection = folderPath === AUTHORS_FOLDER_PATH ? 'authors' : 'pages';
  const ref = { collection, id: pageId };
  // One round of reads (each is a round trip to the database, which may be far): only the
  // references below need the draft first. All of these only read.
  const [doc, fullSchema, pageTypes, preview, live, folders] = await Promise.all([
    // The draft as stored (depth 0): what the editor changes and saves back.
    draftOf(cms, collection, pageId),
    getSchema(cms),
    // A page's type: its name in the editor, and the sections it may add (dynamic-pages.md §7).
    collection === 'pages' ? sitePageTypes(cms, site.id) : undefined,
    openPreview(cms, ref),
    // The live row: the draft may be ahead of it (studio-admin.md §13).
    cms.livePage(ref),
    // The breadcrumb's folder names (the page may move while it is open).
    cms.findDocuments('folders', {
      where: { site: { equals: site.id } },
      select: ['name', 'path'],
      sort: 'path',
      limit: 1000,
    }),
  ]);
  if (!doc) notFound();
  if (collection === 'authors') {
    if (doc.site !== site.id) notFound();
  } else {
    // A page of another site: its own address (the old one may still be bookmarked).
    if (doc.site !== site.id) redirect(`${STUDIO}/pages/${pageId}`);
    const path = typeof doc.path === 'string' ? doc.path : null;
    if (folderOfPath(path) !== folderPath) redirect(editorHref(site.slug, pageId, path));
  }
  const values = doc as unknown as Record<string, unknown>;
  const pageType = pageTypes ? typeById(pageTypes, values.pageType) : undefined;
  const rootSchema = schemaFor(fullSchema, collection);
  const pages = withAllowedSections(rootSchema.pages, pageType, values.body);
  const schema = {
    ...rootSchema,
    // Fields only site admins may change (a page's head code): read-only for everyone else.
    pages: mayOpenSettings(site.role) ? pages : lockAdminOnly(pages),
  };
  const references = await lookupReferences(cms, schema, collectReferences(schema, values));
  return (
    <SiteFrame site={site} user={user} compact>
      <DocumentTitle
        title={
          doc.name
            ? `${String(doc.name)} · Editor`
            : `${collection === 'authors' ? 'Author' : 'Page'} ${pageId}`
        }
      />
      <Editor
        key={`${collection}:${pageId}`}
        superAdmin={site.role === 'super-admin'}
        ai={aiEnabled()}
        aiAttach={aiEnabled() && attachmentsEnabled()}
        pageId={pageId}
        collection={collection}
        site={{ id: site.id, slug: site.slug, name: site.name, domain: site.domain }}
        doc={values}
        live={{ status: String(live?._status ?? 'draft'), path: live?.path ?? null }}
        schema={schema}
        pageTypeName={pageType?.name}
        preview={preview}
        references={references}
        folders={[
          { name: 'Authors', path: AUTHORS_FOLDER_PATH },
          ...folders.map((folder) => ({
            name: String(folder.name),
            path: String(folder.path ?? ''),
          })),
        ]}
      />
    </SiteFrame>
  );
}

/** The editor's old address (`…/sites/<site>/pages/<id>`): on to its place in Content. */
export async function EditorPage(props: AdminViewServerProps) {
  const [, slug = '', , id = ''] = studioSegments(props);
  const pageId = pageIdOf(id);
  if (!slug || pageId === null) notFound();
  const { cms, site } = await requireSite(slug, `${STUDIO}/sites/${slug}/pages/${id}`);
  const doc = await cms.page(pageId);
  if (!doc) notFound();
  if (doc.site !== site.id) redirect(`${STUDIO}/pages/${pageId}`);
  redirect(editorHref(site.slug, pageId, typeof doc.path === 'string' ? doc.path : null));
}
