'use client';

import type { DocRef } from '@/studio/lib/docRef';
import type { ActivityEntry, LivePage } from '@adstia/sdk';
import { useEffect, useState } from 'react';

import { pageInfo } from '@/studio/editor-actions';
import { utcDateTime } from '@/studio/lib/activity';

const when = (value: unknown) => (typeof value === 'string' && value ? utcDateTime(value) : '—');

/** Info (studio-admin.md §16): facts about the page, read again whenever it changes. */
export function InfoPanel({
  siteId,
  doc,
  template,
  status,
  draftPath,
  updatedAt,
}: {
  siteId: number;
  doc: DocRef;
  template: string;
  status: string;
  draftPath: string | null;
  /** The last save: a new one reloads who made it. */
  updatedAt: unknown;
}) {
  const [info, setInfo] = useState<
    { live: LivePage | null; last: ActivityEntry | null } | 'loading' | 'failed'
  >('loading');
  useEffect(() => {
    let current = true;
    pageInfo(siteId, doc)
      .catch(() => ({ ok: false as const }))
      .then((result) => {
        if (current) setInfo(result.ok ? { live: result.live, last: result.last } : 'failed');
      });
    return () => {
      current = false;
    };
  }, [siteId, doc, updatedAt]);

  if (info === 'loading') return <p className="text-sm text-slate-400">Loading…</p>;
  if (info === 'failed') {
    return <p className="text-sm text-red-700">The page’s details could not be loaded.</p>;
  }
  const live = info.live;
  const liveAddress = live?._status === 'published' ? live.path : null;
  const rows: [string, string][] = [
    ['ID', String(doc.id)],
    ['Address', liveAddress ?? 'Not on the site'],
    ...(draftPath && draftPath !== liveAddress
      ? ([['Address when published', draftPath]] as [string, string][])
      : []),
    ['Content type', template],
    ['Status', status],
    ['Created', when(live?.createdAt)],
    [
      'Last update',
      `${when(updatedAt)}${info.last ? ` by ${info.last.userName || 'System'}` : ''}`,
    ],
    ['First published', when(live?.firstPublishedAt)],
    ['Last published', when(live?.publishedAt)],
  ];
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[9rem_1fr] gap-3 py-2.5">
          <dt className="text-slate-500">{label}</dt>
          <dd className="break-words text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
