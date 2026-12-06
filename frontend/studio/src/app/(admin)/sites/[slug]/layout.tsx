import type { ReactNode } from 'react';

import { AppFrame } from '@/components/shell/AppFrame';
import { initialsOf } from '@/components/shell/icons';
import { requireSite } from '@/lib/site-server';

/** Inside a site: "← <site>" back to the sites list, then the site's screens. */
export default async function SiteLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: ReactNode;
}) {
  const { slug } = await params;
  const { user, site } = await requireSite(slug, `/sites/${slug}`);
  return (
    <AppFrame
      back={{ href: '/', label: site.name }}
      nav={[
        { href: `/sites/${site.slug}`, label: 'Dashboard', icon: 'dashboard' },
        { href: `/sites/${site.slug}/content`, label: 'Content', icon: 'content', prefix: true },
      ]}
      user={{ initials: initialsOf(user.name, user.email), label: user.name || user.email }}
    >
      {children}
    </AppFrame>
  );
}
