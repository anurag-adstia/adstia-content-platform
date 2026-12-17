import 'server-only';

import type { StudioCms } from '@/studio/lib/local';
import type { User } from '@adstia/types';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { requireEditor } from '@/studio/lib/cms';
import { siteCards, type SiteCard } from '@/studio/lib/sites';

/** The latest change to any page of each site (one small query per site). */
async function lastPageChanges(cms: StudioCms, siteIds: number[]) {
  const entries = await Promise.all(
    siteIds.map(async (id) => {
      const [latest] = await cms
        .findDocuments('pages', {
          where: { site: { equals: id } },
          select: ['updatedAt'],
          sort: '-updatedAt',
          limit: 1,
        })
        .catch(() => []);
      return [id, typeof latest?.updatedAt === 'string' ? latest.updatedAt : ''] as const;
    }),
  );
  return new Map(entries.filter(([, at]) => at));
}

/** The sites the signed-in editor may open, as cards. Once per request. */
export const getSiteCards = cache(async (next: string) => {
  const editor = await requireEditor(next);
  const sites = await editor.cms.sites();
  const visible = siteCards(editor.user, sites, new Map());
  const ids = visible.map((card) => card.id);
  const [changes, members] = await Promise.all([
    lastPageChanges(editor.cms, ids),
    editor.cms.memberCounts(ids),
  ]);
  const cards = siteCards(editor.user, sites, changes).map((card) => ({
    ...card,
    members: members.get(card.id) ?? 0,
  }));
  return { ...editor, cards };
});

/** The site at `/admin/studio/sites/<slug>`, if the editor may open it; else a 404. */
export const requireSite = cache(
  async (slug: string, next: string): Promise<{ user: User; cms: StudioCms; site: SiteCard }> => {
    const editor = await requireEditor(next);
    const sites = await editor.cms.sites();
    const site = siteCards(editor.user, sites, new Map()).find((card) => card.slug === slug);
    if (!site) notFound();
    return { ...editor, site };
  },
);
