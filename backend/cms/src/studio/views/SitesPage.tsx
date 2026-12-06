import type { AdminViewServerProps } from 'payload';

import { AppFrame } from '@/studio/components/shell/AppFrame';
import { initialsOf } from '@/studio/components/shell/icons';
import { SitesView } from '@/studio/components/sites/SitesView';
import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { StudioRoot } from '@/studio/components/StudioRoot';
import { requestTime } from '@/studio/lib/request-time';
import { STUDIO } from '@/studio/lib/route';
import { getSiteCards } from '@/studio/lib/site-server';

/** The sites list (studio-admin.md §3) at /admin/studio, full screen in Payload's admin. */
export async function SitesPage(_props: AdminViewServerProps) {
  const { user, cards } = await getSiteCards(STUDIO);
  return (
    <StudioRoot>
      <DocumentTitle title="Sites" />
      <AppFrame
        nav={[{ href: STUDIO, label: 'Sites', icon: 'sites' }]}
        user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
      >
        <SitesView cards={cards} canAdd={user.role === 'super-admin'} now={requestTime()} />
      </AppFrame>
    </StudioRoot>
  );
}
