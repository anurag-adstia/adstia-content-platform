'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { editPageWithAi } from '@/studio/ai-actions';
import { AiUsed } from '@/studio/components/AiUsed';
import type { ApplyPlan } from '@/studio/lib/ai/apply';
import type { AttachmentSummary } from '@/studio/lib/ai/attachments';
import { EXACT_MAX_PARTS, exactRequests } from '@/studio/lib/ai/exact';
import type { EditTarget } from '@/studio/lib/ai/edit';
import {
  AI_SECTION_KIND_LABELS,
  type AiAssistRequest,
  type AiEditText,
  type AiPageEditChange,
  type AiExactSummary,
  type AiTurn,
} from '@/studio/lib/ai/types';
import { Icon, AiIcon } from '@/studio/components/shell/icons';
import { AI_BUTTON, cx } from '@/studio/components/ui';

/**
 * The AI tab (docs/architecture/studio-ai.md §6): an instruction for the whole page or the
 * selected block, then the proposed changes to review. Nothing changes until "Apply selected";
 * the editor applies them as edits, with one Undo.
 */

/** Quick picks of the chat for one section: it only rewrites that section's texts. */
export const SECTION_QUICK_PICKS = [
  'Rewrite this section',
  'Shorten',
  'Add more detail',
  'Fix grammar',
  'Make it friendlier',
] as const;

const QUICK_PICKS = [
  'Add an FAQ section',
  'Add a call to action',
  'Write SEO title and description',
  'Shorten all headings',
  'Fix grammar',
  'Make it friendlier',
];

/** What the tab asks with: the texts in scope, and where each one is. */
export interface AiScopeTexts {
  texts: AiEditText[];
  targets: Map<string, EditTarget>;
}

interface Proposal {
  instruction: string;
  /** Word for word from the attached file: how it compares with the file. */
  exact?: AiExactSummary;
  /** The questions and answers that led here (step 2), sent again by "Try again". */
  conversation: AiTurn[];
  changes: AiPageEditChange[];
  dropped: number;
  note?: string;
  sample: boolean;
  used?: string[];
  models?: string[];
  texts: Map<string, AiEditText>;
  targets: Map<string, EditTarget>;
  /** Indexes of the changes ticked. */
  chosen: Set<number>;
}

type State =
  | { kind: 'idle'; message?: string }
  | { kind: 'working' }
  | { kind: 'error'; message: string }
  | { kind: 'review'; proposal: Proposal }
  | {
      kind: 'questions';
      instruction: string;
      questions: string[];
      conversation: AiTurn[];
      sample: boolean;
      used?: string[];
      models?: string[];
    };

export function AiTab({
  selection,
  collectTexts,
  page,
  canAddSections,
  sectionPlace,
  onApply,
  doc,
  canAttach = false,
  section,
  onClose,
  onPending,
}: {
  /** The selected block or row, when there is one: the other scope offered. */
  selection: { path: string; label: string } | null;
  /** The texts in a scope (null: the whole page), read from the page as it is now. */
  collectTexts: (scope: string | null) => AiScopeTexts;
  page: () => AiAssistRequest['page'];
  canAddSections: boolean;
  /** Where new sections go, in words ("after the selected section", "at the end"). */
  sectionPlace: string;
  onApply: (changes: AiPageEditChange[], targets: Map<string, EditTarget>) => ApplyPlan;
  /** The open document: the server reads its AI topic and site (studio-ai-knowledge.md §4). */
  doc: { collection: 'pages' | 'authors'; id: number };
  /** Files can be attached (studio-ai-attachments.md). */
  canAttach?: boolean;
  /**
   * The chat for one section (studio-ai.md §9): always that block or row, never the whole page.
   * Its texts are the only ones the AI is sent, so the only ones it can change.
   */
  section?: { path: string; label: string };
  /** Closes the section chat. */
  onClose?: () => void;
  /** Tells whether questions or a review are waiting, not to be dropped unasked. */
  onPending?: (pending: boolean) => void;
}) {
  const [chosenScope, setScope] = useState<'page' | 'selection'>(selection ? 'selection' : 'page');
  const scope = section ? 'selection' : chosenScope;
  const [instruction, setInstruction] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const request = useRef(0);
  const box = useRef<HTMLTextAreaElement>(null);
  // The AI tab and a section chat can both be on the page.
  const boxId = useId();
  const scoped = section ?? (scope === 'selection' && selection ? selection : null);
  const [file, setFile] = useState<AttachmentSummary | null>(null);
  // With a file: lay its text out word for word (the default), or use it as facts.
  const [fileMode, setFileMode] = useState<'exact' | 'facts'>('exact');
  const [attaching, setAttaching] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileId = useRef<string | null>(null);
  useEffect(() => {
    fileId.current = file?.id ?? null;
  }, [file]);

  // The file is forgotten when the editor closes or the tab is closed (else 2 hours after its
  // last use).
  useEffect(() => {
    const forget = () => {
      if (fileId.current) forgetFile(fileId.current);
    };
    window.addEventListener('pagehide', forget);
    return () => {
      window.removeEventListener('pagehide', forget);
      forget();
    };
  }, []);

  const attach = async (picked: File | undefined) => {
    setFileError(null);
    if (!picked) return;
    if (picked.size > 10 * 1024 * 1024) return setFileError('The file is larger than 10 MB.');
    if (!/\.(pdf|txt|md)$/i.test(picked.name)) return setFileError('Use a PDF, .txt or .md file.');
    setAttaching(true);
    const body = new FormData();
    body.append('file', picked, picked.name);
    body.append('collection', doc.collection);
    body.append('id', String(doc.id));
    const answer = await fetch('/api/studio/ai-files', {
      method: 'POST',
      body,
      credentials: 'same-origin',
    })
      .then(async (response) => ({
        status: response.status,
        body: (await response.json().catch(() => ({}))) as {
          file?: AttachmentSummary;
          error?: string;
        },
      }))
      .catch(() => ({
        status: 0,
        body: { error: 'The CMS cannot be reached. Try again.' } as {
          file?: AttachmentSummary;
          error?: string;
        },
      }));
    setAttaching(false);
    if (!answer.body.file) {
      setFileError(answer.body.error ?? 'The file cannot be attached. Try again.');
      return;
    }
    if (fileId.current) forgetFile(fileId.current);
    setFile(answer.body.file);
    setFileMode('exact');
  };

  const detach = () => {
    if (file) forgetFile(file.id);
    setFile(null);
    setFileError(null);
  };

  // The selection changed: the scope follows it.
  const selectedPath = selection?.path ?? null;
  const [scopeOf, setScopeOf] = useState(selectedPath);
  if (scopeOf !== selectedPath) {
    setScopeOf(selectedPath);
    setScope(selectedPath ? 'selection' : 'page');
  }
  // Leaving the tab while waiting: the answer is ignored.
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const ask = async (text = instruction, conversation: AiTurn[] = []) => {
    const asked = text.trim();
    if (asked.length < 2) {
      box.current?.focus();
      return;
    }
    const mine = ++request.current;
    setState({ kind: 'working' });
    const { texts, targets } = collectTexts(scoped?.path ?? null);
    const result = await editPageWithAi(
      {
        instruction: asked,
        scope: scoped ? scoped.label : 'Whole page',
        page: page(),
        texts,
        canAddSections,
        ...(conversation.length ? { conversation } : {}),
      },
      doc,
      file?.id ?? null,
      fileMode,
    ).catch(() => ({ ok: false as const, message: 'The CMS cannot be reached. Try again.' }));
    if (mine !== request.current) return;
    if (!result.ok && /no longer kept/.test(result.message)) setFile(null);
    if (!result.ok) {
      setState({ kind: 'error', message: result.message });
      return;
    }
    const { changes, dropped, note, questions } = result.data;
    if (questions?.length) {
      setState({
        kind: 'questions',
        instruction: asked,
        questions,
        conversation: [...conversation, { from: 'ai', text: questions.join('\n') }],
        sample: result.sample,
        used: result.used,
        models: result.models,
      });
      return;
    }
    setState({
      kind: 'review',
      proposal: {
        instruction: asked,
        conversation,
        changes,
        dropped,
        note,
        exact: result.data.exact,
        sample: result.sample,
        used: result.used,
        models: result.models,
        texts: new Map(texts.map((item) => [item.id, item])),
        targets,
        // What is not in the file is left unticked (§5).
        chosen: new Set(
          changes.flatMap((change, index) =>
            blockedReason(change, targets) || notInFileOf(change).length ? [] : [index],
          ),
        ),
      },
    });
  };

  const pick = (text: string) => {
    setInstruction(text);
    void ask(text);
  };

  const cancel = () => {
    request.current += 1;
    setState({ kind: 'idle' });
  };

  const apply = (proposal: Proposal) => {
    const chosen = proposal.changes.filter((_, index) => proposal.chosen.has(index));
    const plan = onApply(chosen, proposal.targets);
    const parts = [
      plan.applied
        ? `Applied ${plan.applied} change${plan.applied === 1 ? '' : 's'}. Undo in the notice puts ${plan.applied === 1 ? 'it' : 'them'} back (10 s).`
        : 'Nothing was applied.',
      plan.stale
        ? `${plan.stale} text${plan.stale === 1 ? ' was' : 's were'} edited since you asked, so left as ${plan.stale === 1 ? 'it is' : 'they are'}.`
        : '',
      plan.skipped.length ? `Left out: ${plan.skipped.join('; ')}.` : '',
    ];
    setState({ kind: 'idle', message: parts.filter(Boolean).join(' ') });
  };

  const toggle = (proposal: Proposal, index: number) => {
    const chosen = new Set(proposal.chosen);
    if (chosen.has(index)) chosen.delete(index);
    else chosen.add(index);
    setState({ kind: 'review', proposal: { ...proposal, chosen } });
  };

  // A fresh start: the attached file is forgotten at once, the questions and answers and the
  // instruction are cleared. (A new instruction alone keeps the file, for the next step.)
  const newChat = () => {
    request.current += 1;
    detach();
    setFileMode('exact');
    setInstruction('');
    setState({ kind: 'idle' });
    box.current?.focus();
  };

  const pending = state.kind === 'review' || state.kind === 'questions';
  useEffect(() => {
    onPending?.(pending);
  }, [pending, onPending]);
  // Closed: nothing is waiting any more.
  useEffect(() => () => onPending?.(false), [onPending]);

  const working = state.kind === 'working';
  const started =
    Boolean(file || instruction || fileError) || state.kind !== 'idle' || Boolean(state.message);

  return (
    <div className="space-y-4 text-sm">
      {section ? (
        <div className="flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold text-slate-700">
            <AiIcon width={14} height={14} className="shrink-0" />
            AI for: <span data-testid="ai-section-for">{section.label}</span>
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={newChat}
              disabled={!started}
              title="Start over"
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              New chat
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close the AI for this section"
                className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <Icon name="close" width={16} height={16} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-slate-700">Work on</legend>
            <div className="inline-flex rounded-md border border-slate-300 p-0.5">
              <ScopeButton
                active={!scoped}
                onClick={() => setScope('page')}
                disabled={working}
                label="Whole page"
              />
              {selection && (
                <ScopeButton
                  active={Boolean(scoped)}
                  onClick={() => setScope('selection')}
                  disabled={working}
                  label={selection.label}
                />
              )}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={newChat}
            disabled={!started}
            title="Forget the attached file and start over"
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            New chat
          </button>
        </div>
      )}

      <div>
        <label htmlFor={boxId} className="mb-1 block text-xs font-semibold text-slate-700">
          What should AI do?
        </label>
        <textarea
          id={boxId}
          ref={box}
          value={instruction}
          disabled={working}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
              event.preventDefault();
              void ask();
            }
          }}
          rows={3}
          maxLength={1000}
          placeholder={
            section
              ? 'e.g. Make this section shorter and easier to read'
              : 'e.g. Add a section about discounts for seniors'
          }
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-50"
        />
        {!canAddSections && (
          <p className="mt-1 text-xs text-slate-500" data-testid="ai-text-only">
            {section
              ? 'This chat changes the text of this section only. To add cards, an accordion, a chart or another section, use the AI tab.'
              : 'Here the AI can change text only: it cannot add new sections (cards, an accordion, a chart…) to this page.'}
          </p>
        )}
        {canAttach && (
          <AttachedFile
            file={file}
            attaching={attaching}
            error={fileError}
            disabled={working}
            onPick={(picked) => void attach(picked)}
            onRemove={detach}
            mode={fileMode}
            onMode={setFileMode}
          />
        )}
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-400">⌘↵ to ask</span>
          {working ? (
            <button
              type="button"
              onClick={cancel}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void ask()}
              disabled={instruction.trim().length < 2}
              className={cx(AI_BUTTON, 'rounded-md px-3 py-1.5 text-xs')}
            >
              <Icon name="sparkles" width={14} height={14} />
              Ask AI
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="mb-1 text-xs font-semibold text-slate-700">Quick picks</p>
        <div className="flex flex-wrap gap-1.5">
          {(section ? SECTION_QUICK_PICKS : QUICK_PICKS).map((text) => (
            <button
              key={text}
              type="button"
              disabled={working}
              onClick={() => pick(text)}
              className="rounded-full border border-slate-300 bg-surface px-2.5 py-1 text-xs text-slate-700 hover:border-teal-600 hover:text-teal-800 disabled:opacity-40"
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {state.kind === 'working' && (
        <p role="status" className="flex items-center gap-2 text-xs text-slate-600">
          <span
            aria-hidden
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-700"
          />
          Working on {scoped ? scoped.label : 'the page'}…
        </p>
      )}

      {state.kind === 'idle' && state.message && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          {state.message}
        </p>
      )}

      {state.kind === 'error' && (
        <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-800">
          {state.message}{' '}
          <button type="button" onClick={() => void ask()} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {state.kind === 'questions' && (
        <Questions
          key={state.conversation.length}
          questions={state.questions}
          sample={state.sample}
          used={state.used}
          models={state.models}
          onAnswer={(answer) =>
            void ask(state.instruction, [...state.conversation, { from: 'editor', text: answer }])
          }
          onCancel={() => setState({ kind: 'idle' })}
        />
      )}

      {state.kind === 'review' && (
        <Review
          proposal={state.proposal}
          sectionPlace={sectionPlace}
          canAddSections={canAddSections}
          onToggle={(index) => toggle(state.proposal, index)}
          onAll={(on) =>
            setState({
              kind: 'review',
              proposal: {
                ...state.proposal,
                chosen: new Set(
                  on
                    ? state.proposal.changes.flatMap((change, index) =>
                        blockedReason(change, state.proposal.targets) ? [] : [index],
                      )
                    : [],
                ),
              },
            })
          }
          onApply={() => apply(state.proposal)}
          onAgain={() => void ask(state.proposal.instruction, state.proposal.conversation)}
          onDiscard={() => setState({ kind: 'idle' })}
        />
      )}
    </div>
  );
}

/** The AI's questions (step 2), with a box to answer them, or to let it do its best. */
function Questions({
  questions,
  sample,
  used,
  models,
  onAnswer,
  onCancel,
}: {
  questions: string[];
  sample: boolean;
  used?: string[];
  models?: string[];
  onAnswer: (answer: string) => void;
  onCancel: () => void;
}) {
  const [answer, setAnswer] = useState('');
  const send = () => {
    if (answer.trim().length >= 2) onAnswer(answer.trim());
  };
  return (
    <section
      aria-label="AI questions"
      className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3"
    >
      <AiUsed used={used} models={models} />
      <p className="text-xs font-semibold text-slate-800">
        {questions.length === 1 ? 'The AI has a question' : 'The AI has some questions'}
        {sample ? ' (sample)' : ''}
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-800">
        {questions.map((question) => (
          <li key={question}>{question}</li>
        ))}
      </ol>
      <label htmlFor="ai-answer" className="block text-xs font-semibold text-slate-700">
        Your answer
      </label>
      <textarea
        id="ai-answer"
        autoFocus
        rows={3}
        maxLength={1000}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            send();
          }
        }}
        className="w-full rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={send}
          disabled={answer.trim().length < 2}
          className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Send answer
        </button>
        <button
          type="button"
          onClick={() =>
            onAnswer('No more details: do your best, and say in the note what you assumed.')
          }
          className="rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Skip: do your best
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          Cancel
        </button>
      </div>
    </section>
  );
}

/** Tells the CMS to forget an attached file; fine to call as the page closes. */
function forgetFile(id: string) {
  void fetch(`/api/studio/ai-files/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    keepalive: true,
  }).catch(() => {});
}

/** 📎: a PDF or text file the AI reads with each request, kept for this session only. */
function AttachedFile({
  file,
  attaching,
  error,
  disabled,
  onPick,
  onRemove,
  mode,
  onMode,
}: {
  file: AttachmentSummary | null;
  attaching: boolean;
  error: string | null;
  disabled: boolean;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
  mode: 'exact' | 'facts';
  onMode: (mode: 'exact' | 'facts') => void;
}) {
  const requests = file ? exactRequests(file.characters) : 0;
  return (
    <div className="mt-2">
      {file ? (
        <div className="flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-2 py-1.5 text-xs">
          <Icon name="paperclip" width={16} height={16} className="shrink-0 text-brand-text" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-slate-800">{file.name}</span>
            <span className="text-slate-500">
              {file.pages} page{file.pages === 1 ? '' : 's'} · kept for this session only
            </span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={onRemove}
            aria-label={`Remove ${file.name}`}
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-danger-soft hover:text-danger-text disabled:opacity-40"
          >
            <Icon name="close" width={14} height={14} />
          </button>
        </div>
      ) : null}
      {file && (
        <fieldset className="mt-2 space-y-1 text-xs" disabled={disabled}>
          <legend className="mb-1 font-semibold text-slate-700">How should the AI use it?</legend>
          <label className="flex items-start gap-2">
            <input
              type="radio"
              name="ai-file-mode"
              className="mt-0.5 accent-brand"
              checked={mode === 'exact'}
              onChange={() => onMode('exact')}
            />
            <span>
              <span className="font-medium text-slate-800">Build from the file, word for word</span>
              <span className="block text-slate-500">
                New sections with the file’s exact text; the page’s own text is not changed.{' '}
                {requests > EXACT_MAX_PARTS
                  ? `Long file: name the pages in your instruction (e.g. “pages 1-20”).`
                  : `Takes ${requests} request${requests === 1 ? '' : 's'}.`}
              </span>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input
              type="radio"
              name="ai-file-mode"
              className="mt-0.5 accent-brand"
              checked={mode === 'facts'}
              onChange={() => onMode('facts')}
            />
            <span>
              <span className="font-medium text-slate-800">Use the file as facts</span>
              <span className="block text-slate-500">The AI writes in its own words.</span>
            </span>
          </label>
        </fieldset>
      )}
      {file ? null : (
        <label
          className={`inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-teal-800 hover:underline ${
            attaching || disabled ? 'pointer-events-none opacity-50' : ''
          }`}
        >
          <Icon name="paperclip" width={14} height={14} />{' '}
          {attaching ? 'Reading the file…' : 'Attach file'}
          <input
            type="file"
            accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
            className="sr-only"
            disabled={attaching || disabled}
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = '';
              onPick(picked);
            }}
          />
          <span className="font-normal text-slate-400">PDF, .txt or .md · not saved</span>
        </label>
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** The pieces of a word-for-word section that are not in the file. */
const notInFileOf = (change: AiPageEditChange): string[] => change.notInFile ?? [];

/** How a word-for-word layout compares with the file (§5). */
function ExactSummary({ exact }: { exact: AiExactSummary }) {
  const all = exact.matched === exact.total;
  const coverage = Math.round(exact.coverage * 100);
  return (
    <div
      data-testid="ai-exact"
      className={`rounded-md px-3 py-2 text-xs ${
        all && coverage >= 95 ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'
      }`}
    >
      <strong>
        {exact.matched} of {exact.total} parts match the file exactly
      </strong>{' '}
      · they hold {coverage}% of its text
      {coverage < 95 ? ': some of the file is missing, check before applying.' : '.'}
      {exact.parts > 1 ? ` ${exact.parts} requests.` : ''}
      {exact.unused?.length ? (
        <details className="mt-1" data-testid="ai-unused">
          <summary className="cursor-pointer font-medium">
            Not on the page from the file ({exact.unused.length}
            {exact.unused.length >= 12 ? '+' : ''})
          </summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {exact.unused.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

/** Why a change cannot be applied as it is (too long for its field), or null. */
function blockedReason(change: AiPageEditChange, targets: Map<string, EditTarget>) {
  if (change.kind !== 'text') return null;
  const target = targets.get(change.id);
  return target?.kind === 'field' &&
    target.hardMax !== undefined &&
    change.text.length > target.hardMax
    ? `Too long for this field (${change.text.length} / ${target.hardMax}).`
    : null;
}

function ScopeButton({
  active,
  label,
  disabled,
  onClick,
}: {
  active: boolean;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`max-w-[12rem] truncate rounded px-2.5 py-1 text-xs font-medium ${
        active ? 'bg-brand text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {label}
    </button>
  );
}

function Review({
  proposal,
  sectionPlace,
  canAddSections,
  onToggle,
  onAll,
  onApply,
  onAgain,
  onDiscard,
}: {
  proposal: Proposal;
  sectionPlace: string;
  canAddSections: boolean;
  onToggle: (index: number) => void;
  onAll: (on: boolean) => void;
  onApply: () => void;
  onAgain: () => void;
  onDiscard: () => void;
}) {
  const { changes, chosen } = proposal;
  return (
    <section aria-label="Proposed changes" className="space-y-3">
      {proposal.sample && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <strong>Sample — AI is not connected.</strong> These changes are placeholders that show
          how the flow works. Check every word before publishing.
        </p>
      )}
      <AiUsed used={proposal.used} models={proposal.models} />
      {proposal.note && (
        <p className="rounded-md bg-slate-100 px-3 py-2 text-xs text-slate-700">{proposal.note}</p>
      )}
      {proposal.exact && <ExactSummary exact={proposal.exact} />}
      {changes.length > 0 && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">
            {changes.length} proposed change{changes.length === 1 ? '' : 's'}
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              onClick={() => onAll(true)}
              className="text-teal-800 hover:underline"
            >
              All
            </button>
            <button
              type="button"
              onClick={() => onAll(false)}
              className="text-slate-600 hover:underline"
            >
              None
            </button>
          </span>
        </div>
      )}
      <ul className="space-y-2">
        {changes.map((change, index) => {
          const blocked = blockedReason(change, proposal.targets);
          const id = `ai-change-${index}`;
          return (
            <li key={index}>
              <label
                htmlFor={id}
                className={`flex gap-2 rounded-md border px-3 py-2 ${
                  chosen.has(index)
                    ? 'border-teal-600 bg-teal-50/40'
                    : 'border-slate-200 bg-surface'
                } ${blocked ? 'opacity-70' : 'cursor-pointer'}`}
              >
                <input
                  id={id}
                  type="checkbox"
                  className="mt-0.5 accent-brand"
                  checked={chosen.has(index)}
                  disabled={Boolean(blocked)}
                  onChange={() => onToggle(index)}
                />
                <span className="min-w-0 flex-1">
                  {change.kind === 'text' ? (
                    <TextChange change={change} text={proposal.texts.get(change.id)} />
                  ) : (
                    <SectionChange change={change} place={sectionPlace} />
                  )}
                  {blocked && <span className="mt-1 block text-xs text-red-600">{blocked}</span>}
                  {notInFileOf(change).length > 0 && (
                    <span className="mt-1 block text-xs text-amber-800">
                      Not in the file:{' '}
                      {notInFileOf(change)
                        .map((piece) => `“${piece.length > 80 ? `${piece.slice(0, 80)}…` : piece}”`)
                        .join(', ')}
                    </span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {proposal.dropped > 0 && (
        <p className="text-xs text-slate-500">
          {proposal.dropped} suggestion{proposal.dropped === 1 ? ' was' : 's were'} left out (not
          for a text on this page, or not a change).
          {!canAddSections && ' New sections, such as cards, cannot be added here.'}
        </p>
      )}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-surface pt-3">
        <button
          type="button"
          onClick={onApply}
          disabled={chosen.size === 0}
          className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Apply selected ({chosen.size})
        </button>
        <button
          type="button"
          onClick={onAgain}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="px-2 py-1.5 text-xs text-slate-600 hover:underline"
        >
          Discard
        </button>
      </div>
    </section>
  );
}

function TextChange({
  change,
  text,
}: {
  change: Extract<AiPageEditChange, { kind: 'text' }>;
  text: AiEditText | undefined;
}) {
  const over = text?.maxLength !== undefined && change.text.length > text.maxLength;
  return (
    <>
      <span className="block truncate text-2xs text-slate-500">
        {text ? `${text.place} › ${text.label}` : 'Text'}
      </span>
      {text?.text.trim() ? (
        <span className="mt-0.5 line-clamp-3 block text-xs whitespace-pre-wrap text-slate-400 line-through">
          {text.text}
        </span>
      ) : (
        <span className="mt-0.5 block text-xs text-slate-400 italic">(empty)</span>
      )}
      <span className="mt-0.5 block whitespace-pre-wrap text-slate-900">{change.text}</span>
      {text?.maxLength !== undefined && (
        <span className={`mt-0.5 block text-2xs ${over ? 'text-amber-700' : 'text-slate-400'}`}>
          {change.text.length} / {text.maxLength}
          {over ? ' · longer than advised' : ''}
        </span>
      )}
    </>
  );
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function SectionChange({
  change,
  place,
}: {
  change: Extract<AiPageEditChange, { kind: 'section' }>;
  place: string;
}) {
  const { content, section } = change;
  const holds = content.faq
    ? `${content.faq.length} question${content.faq.length === 1 ? '' : 's'}`
    : content.table
      ? `a table, ${content.table.rows.length} row${content.table.rows.length === 1 ? '' : 's'}`
      : content.quickFacts
        ? `${content.quickFacts.items.length} quick facts`
        : content.cta
          ? `a call to action: “${content.cta.heading}”`
          : content.cards
            ? plural(content.cards.length, 'card')
            : content.accordion
              ? `an accordion, ${plural(content.accordion.length, 'item')}`
              : content.barChart
                ? `a bar chart, ${plural(content.barChart.bars.length, 'bar')}`
                : null;
  // Icons are images: the editor picks them, from the file's ideas.
  const icons = (content.cards ?? []).filter((card) => card.icon);
  return (
    <>
      <span className="block text-2xs text-slate-500">
        New section · {AI_SECTION_KIND_LABELS[section.kind]} · {place}
      </span>
      <span className="mt-0.5 block font-semibold text-slate-900">{section.heading}</span>
      {content.paragraphs[0] && (
        <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600">
          {content.paragraphs[0]}
        </span>
      )}
      {holds && <span className="mt-0.5 block text-xs text-slate-500">With {holds}.</span>}
      {icons.length > 0 && (
        <span className="mt-0.5 block text-xs text-amber-800" data-testid="ai-icon-ideas">
          Add the card icons in the editor. Ideas:{' '}
          {icons.map((card) => `${card.title}: ${card.icon}`).join('; ')}.
        </span>
      )}
    </>
  );
}
