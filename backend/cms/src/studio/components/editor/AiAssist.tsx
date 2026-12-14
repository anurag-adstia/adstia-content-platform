'use client';

import type { StudioField } from '@adstia/sdk';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { assistTextWithAi } from '@/studio/ai-actions';
import { lengthLimitOf, needsText } from '@/studio/lib/ai/assist';
import {
  AI_ASSIST_ACTION_LABELS,
  AI_TONES,
  type AiAssistAction,
  type AiAssistRequest,
  type AiTone,
} from '@/studio/lib/ai/types';
import { fieldLabel } from '@/studio/lib/selection';
import { AiUsed } from '@/studio/components/AiUsed';
import { Icon, AiIcon } from '@/studio/components/shell/icons';

/**
 * ✨ on a text field (docs/architecture/studio-ai.md §5): actions, then up to three
 * alternatives under the field. "Use" hands the chosen text back; the field applies it as if
 * typed (autosave, backup) and offers Undo.
 */

/** What the editor gives every ✨ (PanelContext.ai). */
export interface FieldAssist {
  collection: 'pages' | 'authors';
  /** The document's id: the server reads its AI topic and site (studio-ai-knowledge.md §4). */
  id: number;
  /** The page summary sent with each request, read when asked (the page changes). */
  page: () => AiAssistRequest['page'];
  /** Where the selected fields are ("Hero section"). */
  place: string;
  offerUndo: (text: string, undo: () => void) => void;
}

const ACTIONS: AiAssistAction[] = ['write', 'rewrite', 'shorten', 'expand', 'fixGrammar', 'tone'];

type State =
  | { kind: 'menu' }
  | { kind: 'tones' }
  | { kind: 'working'; action: AiAssistAction; tone?: AiTone }
  | {
      kind: 'results';
      action: AiAssistAction;
      tone?: AiTone;
      options: string[];
      sample: boolean;
      used?: string[];
      models?: string[];
    }
  | { kind: 'error'; action: AiAssistAction; tone?: AiTone; message: string };

/** The ✨ button beside a field's label. */
export function AssistButton({
  label,
  open,
  controls,
  onClick,
}: {
  label: string;
  open: boolean;
  controls: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={`AI for ${label}`}
      title="AI (⌘J)"
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-[background-color,box-shadow] ${
        open ? 'bg-ai-soft ring-1 ring-ai-line' : 'hover:bg-ai-soft hover:ring-1 hover:ring-ai-line'
      }`}
    >
      <AiIcon width={15} height={15} />
    </button>
  );
}

/** ⌘J / Ctrl+J in a field: open its ✨. */
export const isAssistShortcut = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === 'j';

export function AssistPanel({
  id,
  field,
  text,
  assist,
  onUse,
  onClose,
}: {
  id: string;
  field: StudioField;
  /** The field's text now. */
  text: string;
  assist: FieldAssist;
  onUse: (text: string) => void;
  onClose: () => void;
}) {
  const [state, setState] = useState<State>({ kind: 'menu' });
  // Answers to an earlier request (cancelled, or asked again) are ignored.
  const request = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  const label = fieldLabel(field);
  const limit = lengthLimitOf(field);
  const multiline = field.type === 'textarea';
  const empty = text.trim() === '';

  // The first control of each step takes the focus, so the keyboard can carry on.
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [state.kind]);
  // Closed while waiting: the answer has nowhere to go.
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const run = async (action: AiAssistAction, tone?: AiTone) => {
    const mine = ++request.current;
    setState({ kind: 'working', action, tone });
    const result = await assistTextWithAi(
      {
        action,
        tone,
        text,
        field: {
          name: field.name,
          label,
          multiline,
          maxLength: limit?.max,
        },
        place: assist.place,
        page: assist.page(),
      },
      { collection: assist.collection, id: assist.id },
    ).catch(() => ({ ok: false as const, message: 'The CMS cannot be reached. Try again.' }));
    if (mine !== request.current) return;
    setState(
      result.ok
        ? {
            kind: 'results',
            action,
            tone,
            options: result.data.options,
            sample: result.sample,
            used: result.used,
            models: result.models,
          }
        : { kind: 'error', action, tone, message: result.message },
    );
  };

  const cancel = () => {
    request.current += 1;
    setState({ kind: 'menu' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    // The editor's own Escape (select the parent) must not run as well.
    event.preventDefault();
    event.stopPropagation();
    if (state.kind === 'tones') setState({ kind: 'menu' });
    else onClose();
  };

  const title =
    state.kind === 'menu' || state.kind === 'tones'
      ? null
      : state.action === 'tone'
        ? `Tone: ${state.tone ?? AI_TONES[0]}`
        : AI_ASSIST_ACTION_LABELS[state.action];

  return (
    <div
      ref={panel}
      id={id}
      role="group"
      aria-label={`AI for ${label}`}
      onKeyDown={onKeyDown}
      className="mt-2 rounded-lg border border-ai-line bg-ai-soft p-2 text-sm"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ai-text">
          <AiIcon width={14} height={14} />
          {title ?? 'AI'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI"
          className="inline-flex size-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-800"
        >
          <Icon name="close" width={14} height={14} />
        </button>
      </div>

      {state.kind === 'menu' && (
        <div className="flex flex-wrap gap-1.5">
          {ACTIONS.map((action, index) => {
            const disabled = empty && needsText(action);
            return (
              <button
                key={action}
                type="button"
                data-autofocus={index === 0 ? '' : undefined}
                disabled={disabled}
                title={disabled ? 'Type some text first' : undefined}
                onClick={() => (action === 'tone' ? setState({ kind: 'tones' }) : run(action))}
                className={CHIP}
              >
                {AI_ASSIST_ACTION_LABELS[action]}
                {action === 'tone' && <Icon name="chevronRight" width={14} height={14} />}
              </button>
            );
          })}
        </div>
      )}

      {state.kind === 'tones' && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setState({ kind: 'menu' })}
            className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs text-slate-600 hover:bg-slate-200"
          >
            <Icon name="arrowLeft" width={14} height={14} /> Back
          </button>
          {AI_TONES.map((tone, index) => (
            <button
              key={tone}
              type="button"
              data-autofocus={index === 0 ? '' : undefined}
              onClick={() => run('tone', tone)}
              className={CHIP}
            >
              {tone}
            </button>
          ))}
        </div>
      )}

      {state.kind === 'working' && (
        <div className="flex items-center justify-between gap-2">
          <p role="status" className="flex items-center gap-2 text-xs text-slate-600">
            <span
              aria-hidden
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-700"
            />
            Writing…
          </p>
          <button
            type="button"
            data-autofocus=""
            onClick={cancel}
            className="rounded px-1.5 py-1 text-xs text-slate-600 hover:bg-slate-200"
          >
            Cancel
          </button>
        </div>
      )}

      {state.kind === 'error' && (
        <div>
          <p role="alert" className="mb-2 text-xs text-red-700">
            {state.message}
          </p>
          <Footer
            onAgain={() => run(state.action, state.tone)}
            onBack={() => setState({ kind: 'menu' })}
          />
        </div>
      )}

      {state.kind === 'results' && (
        <div>
          {state.sample && (
            <p className="mb-2 rounded bg-amber-50 px-2 py-1 text-2xs text-amber-900">
              <strong>Sample — AI is not connected.</strong> Placeholder wording.
            </p>
          )}
          <div className="mb-2">
            <AiUsed used={state.used} models={state.models} />
          </div>
          {state.options.length === 0 ? (
            <p className="mb-2 text-xs text-slate-600">
              {state.action === 'fixGrammar'
                ? 'No mistakes found.'
                : 'No different wording found. Try another action.'}
            </p>
          ) : (
            <ul className="mb-2 space-y-1.5" aria-label="Suggestions">
              {state.options.map((option, index) => {
                const over = limit !== null && option.length > limit.max;
                const blocked = over && limit.hard;
                return (
                  <li
                    key={option}
                    className="rounded-md border border-slate-200 bg-surface px-2.5 py-2"
                  >
                    <p className="text-sm whitespace-pre-wrap text-slate-800">{option}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span
                        className={`text-2xs ${over ? 'font-semibold text-red-600' : 'text-slate-400'}`}
                      >
                        {limit ? `${option.length} / ${limit.max}` : `${option.length} characters`}
                        {over &&
                          (limit.hard ? ' · too long for this field' : ' · longer than advised')}
                      </span>
                      <button
                        type="button"
                        data-autofocus={blocked ? undefined : ''}
                        disabled={blocked}
                        onClick={() => onUse(option)}
                        aria-label={`Use suggestion ${index + 1}`}
                        className="rounded-md bg-brand px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Use
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Footer
            onAgain={() => run(state.action, state.tone)}
            onBack={() => setState({ kind: 'menu' })}
          />
        </div>
      )}
    </div>
  );
}

const CHIP =
  'rounded-full border border-slate-300 bg-surface px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-300 disabled:hover:text-slate-700';

function Footer({ onAgain, onBack }: { onAgain: () => void; onBack: () => void }) {
  return (
    <div className="flex gap-3 text-xs">
      {/* After any "Use" in the panel: focused only when there is none to use. */}
      <button
        type="button"
        data-autofocus=""
        onClick={onAgain}
        className="font-medium text-teal-800 hover:underline"
      >
        Try again
      </button>
      <button type="button" onClick={onBack} className="text-slate-600 hover:underline">
        Other actions
      </button>
    </div>
  );
}
