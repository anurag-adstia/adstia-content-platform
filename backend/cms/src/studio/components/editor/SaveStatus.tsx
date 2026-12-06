'use client';

import { useEffect, useState } from 'react';

import type { AutosaveStatus } from '@/studio/lib/autosave';

const ago = (at: number, now: number) => {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds} s ago`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min ago` : 'over an hour ago';
};

/** Where autosave is: Saving… / Saved 3 s ago / Not saved, with what to do about it. */
export function SaveStatus({
  status,
  errorCount,
  retry,
}: {
  status: AutosaveStatus;
  errorCount: number;
  retry: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (status.status !== 'saved') return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [status.status]);

  const button = (label: string) => (
    <button type="button" onClick={retry} className="font-semibold underline">
      {label}
    </button>
  );

  let text: React.ReactNode = null;
  let tone = 'text-slate-500';
  switch (status.status) {
    case 'idle':
      return <span className="text-xs text-slate-400" aria-live="polite" />;
    case 'pending':
      text = 'Unsaved changes';
      break;
    case 'saving':
      text = 'Saving…';
      break;
    case 'saved':
      text = `Saved ${ago(status.at, Math.max(now, status.at))}`;
      tone = 'text-emerald-700';
      break;
    case 'refused':
      tone = 'text-red-700';
      text = (
        <>
          Not saved:{' '}
          {errorCount > 0
            ? `${errorCount} field${errorCount > 1 ? 's' : ''} to fix`
            : status.message}
        </>
      );
      break;
    case 'offline':
      tone = 'text-amber-700';
      text =
        status.retryAt === null ? (
          <>Cannot reach the CMS. {button('Retry')}</>
        ) : (
          'Cannot reach the CMS. Retrying…'
        );
      break;
    case 'signed-out':
      tone = 'text-red-700';
      text = (
        <>
          Signed out: not saved.{' '}
          <a href="/admin/login" target="_blank" rel="noopener" className="font-semibold underline">
            Sign in
          </a>{' '}
          in a new tab, then {button('Retry')}
        </>
      );
      break;
    case 'locked':
      tone = 'text-red-700';
      text = 'Another editor has this page: not saved.';
      break;
  }
  return (
    <span
      className={`max-w-80 truncate text-xs ${tone}`}
      aria-live="polite"
      title={status.status === 'refused' ? status.message : undefined}
    >
      {text}
    </span>
  );
}
