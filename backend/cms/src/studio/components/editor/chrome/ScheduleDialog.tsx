'use client';

import type { DocRef } from '@/studio/lib/docRef';
import { useEffect, useId, useState } from 'react';

import { Modal } from '@/studio/components/shell/Modal';
import type { Scheduled } from '@/studio/lib/publishing';
import { cancelPageSchedule, pageSchedule, schedulePage } from '@/studio/publishing-actions';
import { unreachable } from '@/studio/lib/action-result';
import { FIELD, button } from '@/studio/components/ui';

/** "6 Dec 2026, 14:25" in the editor's own time zone (the form asks in it too). */
const localTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Schedule (studio.md §5, milestone 6): publish or unpublish the page at a set time, with
 * Payload's scheduled publishing. What is published is the latest saved draft at that time.
 */
export function ScheduleDialog({
  doc,
  live,
  onClose,
}: {
  doc: DocRef;
  live: boolean;
  onClose: () => void;
}) {
  const [scheduled, setScheduled] = useState<Scheduled[] | 'loading' | 'failed'>('loading');
  const [type, setType] = useState<'publish' | 'unpublish'>('publish');
  const [when, setWhen] = useState('');
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });
  const whenId = useId();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const load = () =>
    pageSchedule(doc)
      .catch(() => ({ ok: false as const }))
      .then((result) => setScheduled(result.ok ? result.scheduled : 'failed'));
  useEffect(() => {
    void load();
    // Loaded once when opened, then after each change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  const submit = async () => {
    const at = new Date(when);
    if (!when || Number.isNaN(at.getTime())) {
      return setState({ busy: false, error: 'Choose a date and time.' });
    }
    setState({ busy: true, error: null });
    const result = await schedulePage(doc, type, at.toISOString()).catch(unreachable);
    if (!result.ok) return setState({ busy: false, error: result.message });
    setState({ busy: false, error: null });
    setWhen('');
    await load();
  };

  const cancel = async (jobId: number) => {
    setState({ busy: true, error: null });
    const result = await cancelPageSchedule(doc, jobId).catch(() => ({ ok: false }));
    setState({ busy: false, error: result.ok ? null : 'It could not be cancelled. Try again.' });
    await load();
  };

  return (
    <Modal
      title="Schedule"
      cancelLabel="Close"
      onClose={onClose}
      onSubmit={() => void submit()}
      actions={
        <button type="submit" disabled={state.busy} className={button({ variant: 'primary' })}>
          {state.busy ? 'Working…' : 'Schedule'}
        </button>
      }
    >
      <fieldset className="flex gap-4 text-sm">
        <legend className="sr-only">What to do</legend>
        <label className="flex items-center gap-1.5">
          <input
            type="radio"
            name="type"
            checked={type === 'publish'}
            onChange={() => setType('publish')}
          />
          Publish
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="radio"
            name="type"
            checked={type === 'unpublish'}
            onChange={() => setType('unpublish')}
          />
          Unpublish
        </label>
      </fieldset>
      <div>
        <label htmlFor={whenId} className="mb-1 block text-sm font-semibold text-slate-700">
          When <span className="font-normal text-slate-500">({zone})</span>
        </label>
        <input
          id={whenId}
          type="datetime-local"
          value={when}
          onChange={(event) => setWhen(event.target.value)}
          className={FIELD}
        />
        <p className="mt-1 text-xs text-slate-500">
          {type === 'publish'
            ? 'The latest saved draft is published at that time.'
            : live
              ? 'The page is taken off the site at that time.'
              : 'The page is not on the site now; this applies if it is published by then.'}
        </p>
      </div>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-700">Scheduled</h3>
        {scheduled === 'loading' ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : scheduled === 'failed' ? (
          <p className="text-sm text-red-700">The schedule could not be loaded.</p>
        ) : scheduled.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing scheduled.</p>
        ) : (
          <ul className="space-y-1" aria-label="Scheduled changes">
            {scheduled.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-1.5 text-sm"
              >
                <span className={item.failed ? 'text-red-700' : undefined}>
                  {item.type === 'publish' ? 'Publish' : 'Unpublish'} · {localTime(item.at)}
                  {item.failed && <> · failed: {item.failed}</>}
                </span>
                <button
                  type="button"
                  disabled={state.busy}
                  onClick={() => void cancel(item.id)}
                  className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                >
                  {item.failed ? 'Dismiss' : 'Cancel'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
