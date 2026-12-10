import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { ContentView } from '@/studio/components/content/ContentView';
import {
  contentParams,
  folderPathOf,
  MAX_PAGE_TEMPLATES,
  newPageTemplates,
  starterOf,
  viewOf,
} from '@/studio/lib/content';
import { topicsByFolder } from '@/studio/lib/ai/context';
import { siteKnowledge } from '@/studio/lib/ai/knowledge-server';
import { aiEnabled } from '@/studio/lib/ai/provider';
import { requestTime } from '@/studio/lib/request-time';
import { contentTypeOf, sitePageTypes, typeOptions } from '@/studio/lib/pageTypes';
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
  const [list, filters, types, folders, singles, starters] = await Promise.all([
    cms.content(site.id, query),
    cms.contentFilters(site.id),
    sitePageTypes(cms, site.id),
    cms.findDocuments('folders', {
      where: { site: { equals: site.id } },
      select: ['name', 'path'],
      sort: 'path',
      limit: 1000,
    }),
    // The homepage, once the site has one (drafts included): New page leaves its type out.
    cms.findDocuments('pages', {
      where: {
        and: [{ site: { equals: site.id } }, { 'pageType.homepage': { equals: true } }],
      },
      select: ['pageType'],
      limit: 10,
    }),
    // Pages marked "Use as a template": New page can start as a copy of one (§17).
    cms.findDocuments('pages', {
      where: { and: [{ site: { equals: site.id } }, { isTemplate: { equals: true } }] },
      select: ['name', 'pageType', 'path'],
      sort: 'name',
      limit: MAX_PAGE_TEMPLATES,
    }),
  ]);
  if (!list) notFound();

  // New page with AI: the site's topics, and the one each folder implies (studio-ai-knowledge.md).
  const knowledge = aiEnabled() ? await siteKnowledge(cms, site.id).catch(() => null) : null;
  const aiTopics = knowledge
    ? {
        topics: knowledge.guides.map(({ id, name, template }) => ({
          id,
          name,
          template: template ?? null,
        })),
        byFolder: topicsByFolder(knowledge.guides, knowledge.folders),
      }
    : undefined;

  // Content types are the site's page types (dynamic-pages.md §7).
  const templates = typeOptions(types);
  const newPage = {
    ...newPageTemplates(
      types,
      singles.map((page) => contentTypeOf(page.pageType)),
    ),
    starters: starters.map(starterOf),
    // AI writes pages of article types; a type can name the page New page copies by default.
    aiTemplates: typeOptions(types.filter((type) => type.article)),
    defaultStarters: Object.fromEntries(
      types.flatMap((type) => (type.starterPage ? [[String(type.id), type.starterPage]] : [])),
    ),
  };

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
        newPage={newPage}
        folders={folders.map((folder) => ({
          id: Number(folder.id),
          name: String(folder.name),
          path: String(folder.path ?? ''),
        }))}
        favorites={favorites}
        canDelete={site.role === 'super-admin' || site.role === 'site-admin'}
        now={requestTime()}
        ai={aiEnabled()}
        aiTopics={aiTopics}
      />
    </SiteFrame>
  );
}
