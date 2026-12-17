'use client';

import type { DocRef } from '@/studio/lib/docRef';
import { useEffect, useState } from 'react';

import { Modal } from '@/studio/components/shell/Modal';
import { utcDateTime } from '@/studio/lib/activity';
import type { VersionRow } from '@/studio/lib/publishing';
import { pageVersions } from '@/studio/publishing-actions';
import { Icon } from '@/studio/components/shell/icons';
import { button } from '@/studio/components/ui';

/**
 * History (studio.md §5, milestone 6): the page's saved versions, newest first. Restoring one
 * makes it the current draft; the live page changes only when someone publishes.
 */
export function HistoryPanel({
  doc,
  updatedAt,
  busy,
  onRestore,
}: {
  doc: DocRef;
  /** The last save: a new one reloads the list. */
  updatedAt: unknown;
  busy: boolean;
  onRestore: (versionId: number) => Promise<void>;
}) {
  const [versions, setVersions] = useState<VersionRow[] | 'loading' | 'failed'>('loading');
  const [confirming, setConfirming] = useState<VersionRow | null>(null);
  useEffect(() => {
    let current = true;
    pageVersions(doc)
      .catch(() => ({ ok: false as const }))
      .then((result) => {
        if (current) setVersions(result.ok ? result.versions : 'failed');
      });
    return () => {
      current = false;
    };
  }, [doc, updatedAt]);

  if (versions === 'loading') return <p className="text-sm text-slate-400">Loading…</p>;
  if (versions === 'failed') {
    return <p className="text-sm text-red-700">The page’s history could not be loaded.</p>;
  }
  return (
    <>
      <ol className="space-y-1" aria-label="Versions">
        {versions.map((version) => (
          <li
            key={version.id}
            className="flex items-center gap-2 rounded-md border border-slate-200 bg-surface px-3 py-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-slate-800">{utcDateTime(version.at)}</span>
              <span className="block truncate text-xs text-slate-500">
                {[
                  version.status === 'published' ? 'Published' : 'Draft',
                  version.autosave && 'autosave',
                  version.latest && 'current',
                  version.name,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            {!version.latest && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(version)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-50"
              >
                <Icon name="restore" width={14} height={14} />
                Restore
              </button>
            )}
          </li>
        ))}
      </ol>
      {versions.length >= 50 && (
        <p className="mt-2 text-xs text-slate-500">The latest 50 versions are kept.</p>
      )}
      {confirming && (
        <Modal
          title="Restore this version?"
          onClose={() => setConfirming(null)}
          onSubmit={async () => {
            await onRestore(confirming.id);
            setConfirming(null);
          }}
          actions={
            <button type="submit" disabled={busy} className={button({ variant: 'primary' })}>
              {busy ? 'Restoring…' : 'Restore'}
            </button>
          }
        >
          <p className="text-sm text-slate-600">
            The page’s content from {utcDateTime(confirming.at)} becomes the current draft. The live
            page does not change until you publish. The current draft stays in the history.
          </p>
        </Modal>
      )}
    </>
  );
}
