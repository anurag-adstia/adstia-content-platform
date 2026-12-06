import type { AdminViewServerProps } from 'payload';

import { AppFrame } from '@/studio/components/shell/AppFrame';
import { initialsOf } from '@/studio/components/shell/icons';
import { SitesView } from '@/studio/components/sites/SitesView';
import { StudioRoot } from '@/studio/components/StudioRoot';
import { requestTime } from '@/studio/lib/request-time';
import { getSiteCards } from '@/studio/lib/site-server';

export const STUDIO_HOME = '/admin/studio';

/** The sites list (studio-admin.md §3) at /admin/studio, full screen in Payload's admin. */
export async function SitesPage(_props: AdminViewServerProps) {
  const { user, cards } = await getSiteCards(STUDIO_HOME);
  return (
    <StudioRoot>
      <AppFrame
        nav={[{ href: STUDIO_HOME, label: 'Sites', icon: 'sites' }]}
        user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
      >
        <SitesView cards={cards} canAdd={user.role === 'super-admin'} now={requestTime()} />
      </AppFrame>
    </StudioRoot>
  );
}
