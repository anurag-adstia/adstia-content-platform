import type { SiteSummary } from '@adstia/sdk';
import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';
import { StudioLink as Link } from '@/studio/components/StudioLink';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { ActivityTabs } from '@/studio/components/dashboard/ActivityTabs';
import { Icon, type IconName } from '@/studio/components/shell/icons';
import { Badge, button, card, cx, PAGE, PageHeader } from '@/studio/components/ui';
import { activityLine, utcDateTime } from '@/studio/lib/activity';
import { requestTime } from '@/studio/lib/request-time';
import { requireSite } from '@/studio/lib/site-server';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import { STUDIO, studioSegments } from '@/studio/lib/route';
import { timeAgo } from '@/studio/lib/sites';

/** Cards with a screen open it (more screens come with later steps). */
const COUNTS: { key: keyof SiteSummary; label: string; icon: IconName; screen?: string }[] = [
  { key: 'pages', label: 'Pages', icon: 'page', screen: 'content' },
  { key: 'assets', label: 'Assets', icon: 'assets', screen: 'assets' },
  { key: 'blocks', label: 'Blocks', icon: 'blocks', screen: 'blocks' },
  { key: 'folders', label: 'Folders', icon: 'folder', screen: 'content' },
  { key: 'authors', label: 'Authors', icon: 'author' },
  { key: 'users', label: 'Users', icon: 'users' },
  { key: 'redirects', label: 'Redirects', icon: 'redirect' },
];

/** A site's dashboard (studio-admin.md §4): who changed it last, its details, counts, activity. */
export async function DashboardPage(props: AdminViewServerProps) {
  const [, slug] = studioSegments(props);
  if (!slug) notFound();
  const { cms, site, user } = await requireSite(slug, `${STUDIO}/sites/${slug}`);
  const [record, summary, team, mine] = await Promise.all([
    cms.site(site.id),
    cms.siteSummary(site.id),
    cms.activity(site.id, { limit: 20 }),
    cms.activity(site.id, { userId: user.id, limit: 20 }),
  ]);
  const now = requestTime();
  const latest = team[0];
  const domains = (record?.domains ?? []).length;

  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={`${site.name} · Dashboard`} />
      <main className={PAGE}>
        <PageHeader
          title={site.name}
          description={
            latest ? (
              <>
                Last updated by{' '}
                <span className="font-medium text-fg">{activityLine(latest, site.slug).who}</span>{' '}
                {timeAgo(latest.updatedAt, now)} · {utcDateTime(latest.updatedAt)}
              </>
            ) : (
              'No changes recorded yet.'
            )
          }
          actions={
            site.domain && (
              <a
                href={`https://${site.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className={button({ variant: 'secondary' })}
              >
                Visit site <Icon name="external" width={16} height={16} />
              </a>
            )
          }
        />

        <section
          aria-label="Site details"
          className={cx(
            card({ padded: false }),
            'flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4',
          )}
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
              <Icon name="globe" width={18} height={18} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-fg">
                {site.domain ?? 'No domain'}
              </span>
              <span className="block text-label text-fg-subtle">
                {domains} domain{domains === 1 ? '' : 's'}
              </span>
            </span>
          </span>
          <span className="sm:ml-auto">
            <Badge tone={site.active ? 'success' : 'danger'} dot>
              {site.active ? 'Active' : 'Inactive'}
            </Badge>
          </span>
        </section>

        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {COUNTS.map(({ key, label, icon, screen }) => {
            const body = (
              <>
                <span className="flex size-8 items-center justify-center rounded-lg bg-sunken text-fg-subtle">
                  <Icon name={icon} width={16} height={16} />
                </span>
                <p className="mt-4 text-2xl font-semibold text-ink tabular-nums">
                  {summary ? summary[key].toLocaleString('en-US') : '—'}
                </p>
                <p className="text-label text-fg-subtle">{label}</p>
              </>
            );
            return (
              <li key={key}>
                {screen ? (
                  <Link
                    href={`/admin/studio/sites/${site.slug}/${screen}`}
                    className={cx(card({ interactive: true, padded: false }), 'block h-full p-4')}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={cx(card({ padded: false }), 'h-full p-4')}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-8">
          <ActivityTabs
            team={team.map((entry) => activityLine(entry, site.slug))}
            mine={mine.map((entry) => activityLine(entry, site.slug))}
            now={now}
          />
        </div>
      </main>
    </SiteFrame>
  );
}
