'use client';

import type { DocRef } from '@/studio/lib/docRef';
import { useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { Modal } from '@/studio/components/shell/Modal';

import { ScheduleDialog } from './ScheduleDialog';
import { useDismiss } from '@/studio/hooks/useDismiss';
import { button } from '@/studio/components/ui';

/**
 * Publish ▾ (studio-admin.md §13): Publish; in the menu, Check page (§32), Schedule
 * (milestone 6) and Unpublish when the page is live.
 */
export function PublishMenu({
  doc,
  live,
  changed,
  busy,
  onPublish,
  onUnpublish,
  onCheck,
  canSchedule = true,
  canUnpublish = true,
}: {
  doc: DocRef;
  live: boolean;
  changed: boolean;
  busy: boolean;
  onPublish: () => void;
  onUnpublish: () => Promise<void>;
  /** Check page… in the menu (studio-admin.md §32): the pre-publish checklist on its own. */
  onCheck?: () => void;
  /** Schedule… in the menu (not for site settings). */
  canSchedule?: boolean;
  /** Unpublish in the menu (not for site settings). */
  canUnpublish?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), [box]);

  const upToDate = live && !changed;
  return (
    <div ref={box} className="relative flex">
      <button
        type="button"
        onClick={onPublish}
        disabled={busy || upToDate}
        title={upToDate ? 'The live page is up to date.' : undefined}
        className="rounded-l-md bg-brand px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:bg-brand/50"
      >
        {busy ? 'Working…' : upToDate ? 'Published' : 'Publish'}
      </button>
      <button
        type="button"
        aria-label="More publishing options"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen((current) => !current)}
        className="rounded-r-md border-l border-teal-900/30 bg-brand px-2 text-white hover:bg-brand-hover disabled:bg-brand/50"
      >
        <Icon name="chevronDown" width={16} height={16} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 w-56 rounded-lg border border-slate-200 bg-surface py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            disabled={upToDate}
            onClick={() => {
              setOpen(false);
              onPublish();
            }}
            className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
          >
            Publish
          </button>
          {onCheck && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCheck();
              }}
              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              Check page…
            </button>
          )}
          {canSchedule && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setScheduling(true);
              }}
              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              Schedule…
            </button>
          )}
          {!canUnpublish ? null : live ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setConfirming(true);
              }}
              className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
            >
              Unpublish
            </button>
          ) : (
            <p className="px-3 py-2 text-xs text-slate-500">Not on the site yet.</p>
          )}
        </div>
      )}
      {scheduling && <ScheduleDialog doc={doc} live={live} onClose={() => setScheduling(false)} />}
      {confirming && (
        <Modal
          title="Unpublish this page?"
          onClose={() => setConfirming(false)}
          onSubmit={async () => {
            await onUnpublish();
            setConfirming(false);
          }}
          actions={
            <button type="submit" disabled={busy} className={button({ variant: 'danger' })}>
              {busy ? 'Working…' : 'Unpublish'}
            </button>
          }
        >
          <p className="text-sm text-slate-600">
            The page is taken off the site; visitors get “not found”. Its content is kept as a draft
            and can be published again.
          </p>
        </Modal>
      )}
    </div>
  );
}
