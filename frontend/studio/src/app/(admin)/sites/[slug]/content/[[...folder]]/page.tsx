import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ContentView } from '@/components/content/ContentView';
import { contentParams, folderPathOf, viewOf } from '@/lib/content';
import { requestTime } from '@/lib/request-time';
import { getSchema } from '@/lib/schema-server';
import { findField } from '@/lib/selection';
import { requireSite } from '@/lib/site-server';
import { favoritesOf } from '@/lib/sites';

type Props = {
  params: Promise<{ slug: string; folder?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { site } = await requireSite(slug, `/sites/${slug}/content`);
  return { title: `${site.name} · Content` };
}

/** A site's content: folders and pages (studio-admin.md §5, §12). */
export default async function ContentPage({ params, searchParams }: Props) {
  const { slug, folder: segments } = await params;
  const folderPath = folderPathOf(segments);
  if (folderPath === undefined) notFound();
  const here = `/sites/${slug}/content${folderPath ?? ''}`;
  const { cms, site, user } = await requireSite(slug, here);

  const view = viewOf(await searchParams);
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
  );
}
