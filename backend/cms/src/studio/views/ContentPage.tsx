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
  SINGLE_PAGE_TEMPLATES,
  starterOf,
  viewOf,
} from '@/studio/lib/content';
import { topicsByFolder } from '@/studio/lib/ai/context';
import { siteKnowledge } from '@/studio/lib/ai/knowledge-server';
import { aiEnabled } from '@/studio/lib/ai/provider';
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
  const [list, filters, schema, folders, singles, starters] = await Promise.all([
    cms.content(site.id, query),
    cms.contentFilters(site.id),
    getSchema(cms),
    cms.findDocuments('folders', {
      where: { site: { equals: site.id } },
      select: ['name', 'path'],
      sort: 'path',
      limit: 1000,
    }),
    // One-per-site pages the site already has (drafts included), left out of New page.
    cms.findDocuments('pages', {
      where: {
        and: [{ site: { equals: site.id } }, { template: { in: [...SINGLE_PAGE_TEMPLATES] } }],
      },
      select: ['template'],
      limit: SINGLE_PAGE_TEMPLATES.length * 2,
    }),
    // Pages marked "Use as a template": New page can start as a copy of one (§17).
    cms.findDocuments('pages', {
      where: { and: [{ site: { equals: site.id } }, { isTemplate: { equals: true } }] },
      select: ['name', 'template', 'path'],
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

  const templates = (findField(schema.pages, 'template')?.options ?? []).map((option) => ({
    value: option.value,
    label: option.label,
  }));
  const newPage = {
    ...newPageTemplates(
      templates,
      singles.map((page) => String(page.template)),
    ),
    starters: starters.map(starterOf),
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
