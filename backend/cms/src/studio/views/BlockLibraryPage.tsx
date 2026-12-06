import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { BlockLibraryView } from '@/studio/components/blocks/BlockLibraryView';
import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { blockUsage, libraryBlocks } from '@/studio/lib/blockLibrary';
import { STUDIO, studioSegments } from '@/studio/lib/route';
import { getSchema } from '@/studio/lib/schema-server';
import { requireSite } from '@/studio/lib/site-server';

/** The Block library (studio-admin.md §15): the blocks editors can add, and where they are used. */
export async function BlockLibraryPage(props: AdminViewServerProps) {
  const [, slug] = studioSegments(props);
  if (!slug) notFound();
  const { cms, site, user } = await requireSite(slug, `${STUDIO}/sites/${slug}/blocks`);
  const [schema, pages] = await Promise.all([getSchema(cms), cms.sitePagesForBlocks(site.id)]);
  if (!pages) notFound();
  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={`${site.name} · Block library`} />
      <BlockLibraryView
        siteSlug={site.slug}
        blocks={libraryBlocks(schema, blockUsage(pages))}
        pageCount={pages.length}
      />
    </SiteFrame>
  );
}
