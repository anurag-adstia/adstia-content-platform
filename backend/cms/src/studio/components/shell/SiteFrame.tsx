import type { ReactNode } from 'react';

import { AppFrame } from '@/studio/components/shell/AppFrame';
import { initialsOf } from '@/studio/components/shell/icons';
import { StudioRoot } from '@/studio/components/StudioRoot';
import { STUDIO } from '@/studio/lib/route';
import { mayOpenSettings, settingsHref } from '@/studio/lib/settings';
import type { SiteCard } from '@/studio/lib/sites';
import type { User } from '@adstia/types';

/** Inside a site: "← <site>" back to the sites list, then the site's screens. */
export function SiteFrame({
  site,
  user,
  compact,
  children,
}: {
  site: SiteCard;
  user: User;
  /** The editor: the sidebar as icons, over the screen when opened (AppFrame). */
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <StudioRoot>
      <AppFrame
        back={{ href: STUDIO, label: site.name }}
        compact={compact}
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
          // Settings: site admins and super-admins (studio-editor-in-content.md §8).
          ...(mayOpenSettings(site.role)
            ? [
                {
                  href: settingsHref(site.slug),
                  label: 'Settings',
                  icon: 'settings' as const,
                  prefix: true,
                },
              ]
            : []),
        ]}
        user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
      >
        {children}
      </AppFrame>
    </StudioRoot>
  );
}
