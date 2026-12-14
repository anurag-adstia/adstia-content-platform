'use client';

import type { DocRef } from '@/studio/lib/docRef';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Modal } from '@/studio/components/shell/Modal';
import { utcDateTime } from '@/studio/lib/activity';
import type { LockHolder } from '@/studio/lib/publishing';
import {
  checkPageLock,
  openPageLock,
  releasePageLock,
  takePageLock,
} from '@/studio/publishing-actions';
import { button } from '@/studio/components/ui';

/** How often an open page checks that nobody has taken it over. */
const CHECK_MS = 30_000;

export type PageLock =
  { state: 'opening' | 'mine' | 'unknown' } | { state: 'other'; by: LockHolder; lost: boolean };

/**
 * The page's lock (studio.md §5, milestone 6), shared with Payload's form: taken on opening,
 * released on leaving, checked every 30 s and whenever a save is refused because of it.
 */
export function usePageLock(doc: DocRef, saveRefused: boolean, onTaken: () => void) {
  const [lock, setLock] = useState<PageLock>({ state: 'opening' });
  const held = useRef(false);

  useEffect(() => {
    let current = true;
    openPageLock(doc)
      .catch(() => ({ ok: false as const }))
      .then((result) => {
        if (!current) return;
        if (result.ok) {
          held.current = true;
          setLock({ state: 'mine' });
        } else if ('by' in result) {
          setLock({ state: 'other', by: result.by, lost: false });
        } else {
          setLock({ state: 'unknown' });
        }
      });
    const release = () => void releasePageLock(doc);
    window.addEventListener('pagehide', release);
    return () => {
      current = false;
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [doc]);

  const check = useCallback(async () => {
    const result = await checkPageLock(doc).catch(() => null);
    if (result && !result.ok && 'by' in result) {
      setLock({ state: 'other', by: result.by, lost: held.current });
    }
    return result;
  }, [doc]);

  // Someone may take the page over from Payload's form or another studio tab.
  useEffect(() => {
    if (lock.state !== 'mine') return;
    const timer = setInterval(() => void check(), CHECK_MS);
    return () => clearInterval(timer);
  }, [lock.state, check]);

  const takeOver = useCallback(async () => {
    const result = await takePageLock(doc).catch(() => ({ ok: false }));
    if (!result.ok) return false;
    held.current = true;
    setLock({ state: 'mine' });
    onTaken();
    return true;
  }, [doc, onTaken]);

  // A save refused because of a lock: say who has the page. If their lock has just run out,
  // the page is free again: take it and save.
  useEffect(() => {
    if (!saveRefused) return;
    void check().then((result) => {
      if (result?.ok) void takeOver();
    });
  }, [saveRefused, check, takeOver]);

  return { lock, takeOver };
}

/** "Anna is editing this page": Take over, or go back. */
export function LockDialog({
  lock,
  onTakeOver,
  onBack,
}: {
  lock: Extract<PageLock, { state: 'other' }>;
  onTakeOver: () => Promise<boolean>;
  onBack: () => void;
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  return (
    <Modal
      title={`${lock.by.name} is editing this page`}
      cancelLabel="Back to content"
      onClose={onBack}
      onSubmit={async () => {
        setState('busy');
        setState((await onTakeOver()) ? 'idle' : 'failed');
      }}
      actions={
        <button
          type="submit"
          disabled={state === 'busy'}
          className={button({ variant: 'primary' })}
        >
          {state === 'busy' ? 'Taking over…' : 'Take over'}
        </button>
      }
    >
      <p className="text-sm text-slate-600">
        {lock.lost
          ? 'They took the page over, so your latest changes are not saved. They are kept in this browser: take over again to save them, which stops them from saving theirs.'
          : `They opened it at ${utcDateTime(lock.by.since)}. Two people editing at once would overwrite each other’s changes. If you take over, they can no longer save theirs.`}
      </p>
      {state === 'failed' && (
        <p className="text-sm text-red-700">The page could not be taken over. Try again.</p>
      )}
    </Modal>
  );
}
