import type { SiteSummary } from '@adstia/sdk';
import type { Metadata } from 'next';
import Link from 'next/link';

import { ActivityTabs } from '@/components/dashboard/ActivityTabs';
import { Icon, type IconName } from '@/components/shell/icons';
import { activityLine, utcDateTime } from '@/lib/activity';
import { requestTime } from '@/lib/request-time';
import { requireSite } from '@/lib/site-server';
import { timeAgo } from '@/lib/sites';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { site } = await requireSite(slug, `/sites/${slug}`);
  return { title: `${site.name} · Dashboard` };
}

const COUNTS: { key: keyof SiteSummary; label: string; icon: IconName }[] = [
  { key: 'pages', label: 'Pages', icon: 'page' },
  { key: 'assets', label: 'Assets', icon: 'assets' },
  { key: 'blocks', label: 'Blocks', icon: 'blocks' },
  { key: 'folders', label: 'Folders', icon: 'folder' },
  { key: 'authors', label: 'Authors', icon: 'author' },
  { key: 'users', label: 'Users', icon: 'users' },
  { key: 'redirects', label: 'Redirects', icon: 'redirect' },
];

/** A site's dashboard (studio-admin.md §4): who changed it last, its details, counts, activity. */
export default async function SiteDashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { cms, site, user } = await requireSite(slug, `/sites/${slug}`);
  const [record, summary, team, mine, recent] = await Promise.all([
    cms.site(site.id),
    cms.siteSummary(site.id),
    cms.activity(site.id, { limit: 20 }),
    cms.activity(site.id, { userId: user.id, limit: 20 }),
    cms.findDocuments('pages', {
      where: { site: { equals: site.id } },
      select: ['name', 'path', '_status', 'updatedAt'],
      sort: '-updatedAt',
      limit: 15,
    }),
  ]);
  const now = requestTime();
  const latest = team[0];
  const domains = (record?.domains ?? []).length;

  return (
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
        {COUNTS.map(({ key, label, icon }) => (
          <li key={key} className="rounded-xl border border-slate-200 bg-white p-4">
            <Icon name={icon} className="text-slate-400" />
            <p className="mt-3 text-2xl font-semibold text-[#1b2440]">
              {summary ? summary[key].toLocaleString('en-US') : '—'}
            </p>
            <p className="text-sm text-slate-500">{label}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <ActivityTabs
          team={team.map((entry) => activityLine(entry, site.slug))}
          mine={mine.map((entry) => activityLine(entry, site.slug))}
          now={now}
        />
      </div>

      {/* Until the content list (A3) exists, the way into the editor. Remove with A3. */}
      <section aria-labelledby="recent-title" className="mt-8">
        <h2 id="recent-title" className="mb-3 text-lg font-semibold text-[#1b2440]">
          Recently changed pages
        </h2>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {recent.map((page) => (
            <li key={String(page.id)}>
              <Link
                href={`/sites/${site.slug}/pages/${String(page.id)}`}
                className="flex items-center gap-4 px-6 py-3 hover:bg-slate-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">
                    {String(page.name)}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {String(page.path ?? '')}
                  </span>
                </span>
                <span className="text-xs text-slate-500">
                  {page._status === 'published' ? 'Published' : 'Draft'}
                </span>
                <span className="w-28 text-right text-xs text-slate-500">
                  {timeAgo(String(page.updatedAt), now)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
