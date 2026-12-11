import type { SiteSummary } from '@adstia/sdk';
import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';
import { StudioLink as Link } from '@/studio/components/StudioLink';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { ActivityTabs } from '@/studio/components/dashboard/ActivityTabs';
import { Icon, type IconName } from '@/studio/components/shell/icons';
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
      <main className="mx-auto max-w-6xl px-10 py-12">
        <h1 className="text-3xl font-bold tracking-tight text-[#1b2440]">{site.name}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {latest ? (
            <>
              Last updated by{' '}
              <span className="font-medium text-slate-700">
                {activityLine(latest, site.slug).who}
              </span>{' '}
              {timeAgo(latest.updatedAt, now)} · {utcDateTime(latest.updatedAt)}
            </>
          ) : (
            'No changes recorded yet.'
          )}
        </p>

        <section
          aria-label="Site details"
          className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl bg-[#1b2440] px-6 py-5 text-white"
        >
          <span className="flex items-center gap-2">
            <Icon name="globe" className="text-teal-300" />
            <span className="font-medium">{site.domain ?? 'No domain'}</span>
          </span>
          <span className="text-sm">
            <span className="text-slate-300">Status </span>
            <span className={site.active ? 'text-emerald-300' : 'font-semibold text-red-300'}>
              {site.active ? 'Active' : 'Inactive'}
            </span>
          </span>
          <span className="text-sm text-slate-300">
            {domains} domain{domains === 1 ? '' : 's'}
          </span>
          {site.domain && (
            <a
              href={`https://${site.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20"
            >
              Visit site <Icon name="external" width={16} height={16} />
            </a>
          )}
        </section>

        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {COUNTS.map(({ key, label, icon, screen }) => {
            const body = (
              <>
                <Icon name={icon} className="text-slate-400" />
                <p className="mt-3 text-2xl font-semibold text-[#1b2440]">
                  {summary ? summary[key].toLocaleString('en-US') : '—'}
                </p>
                <p className="text-sm text-slate-500">{label}</p>
              </>
            );
            return (
              <li key={key}>
                {screen ? (
                  <Link
                    href={`/admin/studio/sites/${site.slug}/${screen}`}
                    className="block h-full rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-600 hover:shadow-sm"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="h-full rounded-xl border border-slate-200 bg-white p-4">
                    {body}
                  </div>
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
