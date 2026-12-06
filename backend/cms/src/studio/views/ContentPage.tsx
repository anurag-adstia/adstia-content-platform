import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { ContentView } from '@/studio/components/content/ContentView';
import { contentParams, folderPathOf, viewOf } from '@/studio/lib/content';
import { requestTime } from '@/studio/lib/request-time';
import { getSchema } from '@/studio/lib/schema-server';
import { findField } from '@/studio/lib/selection';
import { requireSite } from '@/studio/lib/site-server';
import { favoritesOf } from '@/studio/lib/sites';
import { EditorInContent } from '@/studio/views/EditorPage';
import { STUDIO, searchParamsOf, studioSegments } from '@/studio/lib/route';

/** A site's content: folders and pages (studio-admin.md §5, §12). */
export async function ContentPage(props: AdminViewServerProps) {
  const [, slug, , ...segments] = studioSegments(props);
  if (!slug) notFound();
  // A page in the editor: …/content/<folder path>/~/<id> (studio-editor-in-content.md §3.1).
  const at = segments.indexOf('~');
  if (at !== -1) {
    return (
      <EditorInContent
        slug={slug}
        folderSegments={segments.slice(0, at)}
        rest={segments.slice(at + 1)}
      />
    );
  }
  const folderPath = folderPathOf(segments.length ? segments : undefined);
  if (folderPath === undefined) notFound();
  const here = `${STUDIO}/sites/${slug}/content${folderPath ?? ''}`;
  const { cms, site, user } = await requireSite(slug, here);

  const view = viewOf(searchParamsOf(props));
  const favorites = favoritesOf(user).pages;
  const query = contentParams(view, folderPath, favorites);
  const [list, filters, schema, folders] = await Promise.all([
    cms.content(site.id, query),
    cms.contentFilters(site.id),
    getSchema(cms),
    cms.findDocuments('folders', {
      where: { site: { equals: site.id } },
      select: ['name', 'path'],
      sort: 'path',
      limit: 1000,
    }),
  ]);
  if (!list) notFound();

  const templates = (findField(schema.pages, 'template')?.options ?? []).map((option) => ({
    value: option.value,
    label: option.label,
  }));

  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={`${site.name} · Content`} />
      <ContentView
        key={`${folderPath}?${JSON.stringify(view)}`}
        site={{ id: site.id, slug: site.slug, name: site.name }}
        list={list}
        view={view}
        folderPath={folderPath}
        params={query}
        filters={filters}
        templates={templates}
        folders={folders.map((folder) => ({
          id: Number(folder.id),
          name: String(folder.name),
          path: String(folder.path ?? ''),
        }))}
        favorites={favorites}
        canDelete={site.role === 'super-admin' || site.role === 'site-admin'}
        now={requestTime()}
      />
    </SiteFrame>
  );
}
