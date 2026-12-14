'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useState } from 'react';

import { Avatar, Icon, initialsOf, type IconName } from '@/studio/components/shell/icons';
import { card, cx, tab as tabClass } from '@/studio/components/ui';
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
    <section aria-labelledby="activity-title" className={card({ padded: false })}>
      <div className="flex flex-wrap items-end gap-x-8 border-b border-line px-5 pt-4">
        <h2 id="activity-title" className="pb-3 text-lg font-semibold text-ink">
          Activity
        </h2>
        <div role="tablist" aria-label="Activity" className="flex gap-6">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="tab"
              id={`activity-tab-${entry.key}`}
              aria-selected={tab === entry.key}
              aria-controls="activity-panel"
              onClick={() => setTab(entry.key)}
              className={tabClass(tab === entry.key)}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      <div id="activity-panel" role="tabpanel" aria-labelledby={`activity-tab-${tab}`}>
        {lines.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-fg-subtle">{current.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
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
        <span className="block truncate text-sm text-fg-muted">
          <span className="font-medium text-fg">{line.who}</span> {line.did}{' '}
          <span className="font-medium text-fg">{line.target}</span>
        </span>
        {line.path && <span className="block truncate text-xs text-fg-subtle">{line.path}</span>}
      </span>
      <time dateTime={line.at} className="shrink-0 text-xs text-fg-subtle tabular-nums">
        {timeAgo(line.at, now)}
      </time>
    </>
  );
  const className = 'flex items-center gap-3 px-5 py-3';
  return line.href ? (
    <Link href={line.href} className={cx(className, 'transition-colors hover:bg-slate-50')}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
