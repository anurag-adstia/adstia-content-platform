'use client';

import type { DocRef } from '@/studio/lib/docRef';
import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { DANGER_BUTTON, Modal } from '@/studio/components/shell/Modal';

import { ScheduleDialog } from './ScheduleDialog';

/**
 * Publish ▾ (studio-admin.md §16): Publish; in the menu, Schedule (milestone 6) and Unpublish
 * when the page is live.
 */
export function PublishMenu({
  doc,
  live,
  changed,
  busy,
  onPublish,
  onUnpublish,
  canSchedule = true,
  canUnpublish = true,
}: {
  doc: DocRef;
  live: boolean;
  changed: boolean;
  busy: boolean;
  onPublish: () => void;
  onUnpublish: () => Promise<void>;
  /** Schedule… in the menu (not for site settings). */
  canSchedule?: boolean;
  /** Unpublish in the menu (not for site settings). */
  canUnpublish?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !box.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const upToDate = live && !changed;
  return (
    <div ref={box} className="relative flex">
      <button
        type="button"
        onClick={onPublish}
        disabled={busy || upToDate}
        title={upToDate ? 'The live page is up to date.' : undefined}
        className="rounded-l-md bg-teal-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-teal-700/50"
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
        className="rounded-r-md border-l border-teal-900/30 bg-teal-700 px-2 text-white hover:bg-teal-800 disabled:bg-teal-700/50"
      >
        <Icon name="chevronDown" width={16} height={16} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 w-56 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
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
            <button type="submit" disabled={busy} className={DANGER_BUTTON}>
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
