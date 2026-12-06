import type { ReactNode } from 'react';

import { AppFrame } from '@/studio/components/shell/AppFrame';
import { initialsOf } from '@/studio/components/shell/icons';
import { StudioRoot } from '@/studio/components/StudioRoot';
import { STUDIO } from '@/studio/lib/route';
import type { SiteCard } from '@/studio/lib/sites';
import type { User } from '@adstia/types';

/** Inside a site: "← <site>" back to the sites list, then the site's screens. */
export function SiteFrame({
  site,
  user,
  children,
}: {
  site: SiteCard;
  user: User;
  children: ReactNode;
}) {
  return (
    <StudioRoot>
      <AppFrame
        back={{ href: STUDIO, label: site.name }}
        nav={[
          { href: `${STUDIO}/sites/${site.slug}`, label: 'Dashboard', icon: 'dashboard' },
          {
            href: `${STUDIO}/sites/${site.slug}/content`,
            label: 'Content',
            icon: 'content',
            prefix: true,
          },
          { href: `${STUDIO}/sites/${site.slug}/blocks`, label: 'Block library', icon: 'blocks' },
          { href: `${STUDIO}/sites/${site.slug}/assets`, label: 'Assets', icon: 'assets' },
        ]}
        user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
      >
        {children}
      </AppFrame>
    </StudioRoot>
  );
}
