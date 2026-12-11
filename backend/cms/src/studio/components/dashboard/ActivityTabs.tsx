'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useState } from 'react';

import { Avatar, Icon, initialsOf, type IconName } from '@/studio/components/shell/icons';
import type { ActivityLine } from '@/studio/lib/activity';
import { timeAgo } from '@/studio/lib/sites';

const ACTION_ICONS: Record<ActivityLine['action'], { icon: IconName; tone: string }> = {
  created: { icon: 'plus', tone: 'bg-sky-50 text-sky-700' },
  updated: { icon: 'pencil', tone: 'bg-slate-100 text-slate-600' },
  published: { icon: 'check', tone: 'bg-emerald-50 text-emerald-700' },
  unpublished: { icon: 'eyeOff', tone: 'bg-amber-50 text-amber-700' },
  moved: { icon: 'move', tone: 'bg-violet-50 text-violet-700' },
  deleted: { icon: 'trash', tone: 'bg-red-50 text-red-700' },
};

const TABS = [
  { key: 'team', label: 'Team', empty: 'No changes recorded on this site yet.' },
  { key: 'mine', label: 'My last edits', empty: 'You have not changed anything on this site yet.' },
] as const;

/** The dashboard's activity (studio-admin.md §4): the whole team's, or the editor's own. */
export function ActivityTabs({
  team,
  mine,
  now,
}: {
  team: ActivityLine[];
  mine: ActivityLine[];
  now: number;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('team');
  const lines = tab === 'team' ? team : mine;
  const current = TABS.find((entry) => entry.key === tab)!;
  return (
    <section
      aria-labelledby="activity-title"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex items-center gap-6 border-b border-slate-200 px-6">
        <h2 id="activity-title" className="py-4 text-lg font-semibold text-[#1b2440]">
          Activity
        </h2>
        <div role="tablist" aria-label="Activity" className="flex gap-1 self-stretch">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="tab"
              id={`activity-tab-${entry.key}`}
              aria-selected={tab === entry.key}
              aria-controls="activity-panel"
              onClick={() => setTab(entry.key)}
              className={`border-b-2 px-3 text-sm font-medium ${
                tab === entry.key
                  ? 'border-teal-600 text-[#1b2440]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      <div id="activity-panel" role="tabpanel" aria-labelledby={`activity-tab-${tab}`}>
        {lines.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">{current.empty}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {lines.map((line) => (
              <li key={line.id}>
                <Line line={line} now={now} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Line({ line, now }: { line: ActivityLine; now: number }) {
  const { icon, tone } = ACTION_ICONS[line.action];
  const body = (
    <>
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon name={icon} width={16} height={16} />
      </span>
      <Avatar initials={initialsOf(line.who, line.who)} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-slate-700">
          <span className="font-medium text-slate-900">{line.who}</span> {line.did}{' '}
          <span className="font-medium text-slate-900">{line.target}</span>
        </span>
        {line.path && <span className="block truncate text-xs text-slate-500">{line.path}</span>}
      </span>
      <time dateTime={line.at} className="shrink-0 text-xs text-slate-500">
        {timeAgo(line.at, now)}
      </time>
    </>
  );
  const className = 'flex items-center gap-3 px-6 py-3';
  return line.href ? (
    <Link href={line.href} className={`${className} hover:bg-slate-50`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
