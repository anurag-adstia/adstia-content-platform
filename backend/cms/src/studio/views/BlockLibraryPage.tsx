import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { BlockLibraryView } from '@/studio/components/blocks/BlockLibraryView';
import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { blockUsage, libraryBlocks } from '@/studio/lib/blockLibrary';
import { listShape } from '@/studio/lib/clipboard';
import { librarySaved } from '@/studio/lib/saved';
import { dataFields, fieldLabel } from '@/studio/lib/selection';
import { searchParamsOf, STUDIO, studioSegments } from '@/studio/lib/route';
import { getSchema } from '@/studio/lib/schema-server';
import { requireSite } from '@/studio/lib/site-server';

/**
 * The Block library (studio-admin.md §15, §19.3): the blocks editors can add and where they are
 * used, and the site's saved sections.
 */
export async function BlockLibraryPage(props: AdminViewServerProps) {
  const [, slug] = studioSegments(props);
  if (!slug) notFound();
  const { cms, site, user } = await requireSite(slug, `${STUDIO}/sites/${slug}/blocks`);
  const [schema, pages, savedRows, savedData] = await Promise.all([
    getSchema(cms),
    cms.sitePagesForBlocks(site.id),
    cms.savedSections(site.id),
    cms.findDocuments('saved-sections', {
      where: { site: { equals: site.id } },
      select: ['data'],
      limit: 1000,
    }),
  ]);
  if (!pages) notFound();
  const blocks = libraryBlocks(schema, blockUsage(pages));
  // Saved rows fit the page's top-level lists of rows (Content sections, About sections).
  const rowLists = dataFields(schema.pages)
    .filter((field) => field.type === 'array')
    .map((field) => ({
      label: `${fieldLabel(field)} (${field.labels?.singular ?? 'row'})`,
      shape: listShape(field),
    }));
  const data = new Map(savedData.map((doc) => [Number(doc.id), doc.data]));
  const saved = librarySaved(
    schema,
    savedRows ?? [],
    (id) => data.get(id),
    (blockType) => blocks.find((block) => block.slug === blockType)?.places,
    rowLists,
  );
  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={`${site.name} · Block library`} />
      <BlockLibraryView
        siteSlug={site.slug}
        blocks={blocks}
        pageCount={pages.length}
        saved={saved}
        initialTab={searchParamsOf(props).tab === 'saved' ? 'saved' : 'blocks'}
      />
    </SiteFrame>
  );
}
