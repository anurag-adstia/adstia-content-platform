import type { Metadata } from 'next';

import { AppFrame } from '@/components/shell/AppFrame';
import { initialsOf } from '@/components/shell/icons';
import { SitesView } from '@/components/sites/SitesView';
import { requestTime } from '@/lib/request-time';
import { getSiteCards } from '@/lib/site-server';

export const metadata: Metadata = { title: 'Sites' };

/** The sites list (studio-admin.md §3), Storyblok's "Spaces". */
export default async function SitesPage() {
  const { user, cards } = await getSiteCards('/');
  return (
    <AppFrame
      nav={[{ href: '/', label: 'Sites', icon: 'sites' }]}
      user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
    >
      <SitesView cards={cards} canAdd={user.role === 'super-admin'} now={requestTime()} />
    </AppFrame>
  );
}
