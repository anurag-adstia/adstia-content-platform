import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { AssetsView } from '@/studio/components/assets/AssetsView';
import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { assetQueryOf } from '@/studio/lib/assets';
import { STUDIO, searchParamsOf, studioSegments } from '@/studio/lib/route';
import { requireSite } from '@/studio/lib/site-server';

/** A site's media library (studio-admin.md §14). */
export async function AssetsPage(props: AdminViewServerProps) {
  const [, slug] = studioSegments(props);
  if (!slug) notFound();
  const base = `${STUDIO}/sites/${slug}/assets`;
  const { cms, site, user } = await requireSite(slug, base);
  const query = assetQueryOf(searchParamsOf(props));
  const result = await cms.assets(site.id, query);
  if (!result) notFound();
  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={`${site.name} · Assets`} />
      <AssetsView
        key={JSON.stringify(query)}
        site={{ id: site.id, slug: site.slug }}
        base={base}
        query={query}
        initial={result.assets}
        total={result.total}
        canDelete={site.role === 'super-admin' || site.role === 'site-admin'}
      />
    </SiteFrame>
  );
}
