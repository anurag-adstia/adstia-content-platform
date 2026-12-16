'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { createPageWithAi, fillTemplateWithAi, planPageWithAi } from '@/studio/ai-actions';
import {
  AI_SECTION_KIND_LABELS,
  AI_SECTION_KINDS,
  AI_TONES,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  type AiPagePlan,
  type AiPlannedSection,
  type AiSectionKind,
  type AiTone,
} from '@/studio/lib/ai/types';
import { joinPath } from '@/lib/paths';
import { editorHref, startersFor, type PageStarter } from '@/studio/lib/content';
import { AiUsed } from '@/studio/components/AiUsed';
import { FormError, FormField, Modal } from '@/studio/components/shell/Modal';

import type { NewPageDraft } from './CreateDialogs';
import { FolderSelect, type FolderOption } from './FolderSelect';
import { button, FIELD_SM, FIELD } from '@/studio/components/ui';
import { Icon } from '@/studio/components/shell/icons';
import { unreachable } from '@/studio/lib/action-result';

/**
 * Create new → Page → Start with AI (docs/architecture/studio-ai.md §4): a brief, then a plan
 * to review and edit, then the draft is written and the editor opens on it. Nothing is
 * published; until the AI backend exists, answers are labelled samples.
 */

type Step = 'brief' | 'plan' | 'writing' | 'done';

/** "12 / 60", amber once over: search engines cut longer titles and descriptions. */
function Count({ value, max }: { value: string; max: number }) {
  const over = value.length > max;
  return (
    <span
      className={`text-xs tabular-nums ${over ? 'font-semibold text-warning-text' : 'text-fg-subtle'}`}
    >
      {value.length} / {max}
    </span>
  );
}

function SampleNote() {
  return (
    <p className="rounded-md bg-warning-soft px-3 py-2 text-xs text-warning-text">
      <strong>Sample — AI is not connected.</strong> These answers are placeholders that show how
      the flow works. Check every word before publishing.
    </p>
  );
}

function Working({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-fg-muted">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-brand"
      />
      {text}
    </p>
  );
}

/** The site's AI topics (studio-ai-knowledge.md §3.2), and the topic each folder implies. */
export interface AiTopics {
  /** `template`: the page new AI pages on the topic start from (§5). */
  topics: { id: number; name: string; template?: number | null }[];
  /** Folder id → the topic its pages use (inherited from parent folders); top level: "0". */
  byFolder: Record<string, number>;
}

export function AiPageDialog({
  site,
  templates,
  initial,
  folders,
  topics,
  starters = [],
  defaultStarters = {},
  onClose,
  onStartBlank,
}: {
  site: { id: number; slug: string };
  /** The content types AI can draft: the site's article page types. */
  templates: { value: string; label: string }[];
  /** What was typed in the normal dialog, carried over. */
  initial: NewPageDraft;
  folders: FolderOption[];
  topics?: AiTopics;
  /** Pages marked "Use as a template" (any content type): AI can rewrite one's text. */
  starters?: PageStarter[];
  /** Content type → its starter page (the page type's): the layout AI pages start from. */
  defaultStarters?: Record<string, number>;
  onClose: () => void;
  /** Back to the normal New page dialog, with what is typed here. */
  onStartBlank: (draft: NewPageDraft) => void;
}) {
  const router = useRouter();
  // The content types AI can write (article page types, dynamic-pages.md §7).
  const aiTemplates = templates;

  const [step, setStep] = useState<Step>('brief');
  const [topic, setTopic] = useState(initial.name);
  const [audience, setAudience] = useState('');
  const [keywords, setKeywords] = useState('');
  const [tone, setTone] = useState<AiTone>(AI_TONES[0]);
  const [template, setTemplate] = useState(
    aiTemplates.some((option) => option.value === initial.template)
      ? initial.template
      : (aiTemplates[0]?.value ?? ''),
  );
  const [folder, setFolder] = useState(initial.folder);
  // Typed in New page or here; empty: the address is made from the page's name.
  const [slug, setSlug] = useState(initial.slug);
  const cleanSlug = slug.trim().replace(/^\/+|\/+$/g, '');
  const slugAddress = cleanSlug
    ? joinPath(folders.find((option) => option.id === folder)?.path ?? null, cleanSlug)
    : null;
  const folderTopic = (id: number | null) => topics?.byFolder[String(id ?? 0)] ?? null;
  // The folder's topic until one is picked here.
  const [guide, setGuide] = useState<number | null>(folderTopic(initial.folder));
  const [guidePicked, setGuidePicked] = useState(false);
  const [used, setUsed] = useState<string[] | undefined>(undefined);
  const [models, setModels] = useState<string[] | undefined>(undefined);
  // Start from: a template whose layout the page takes (studio-ai.md §10), or null for the
  // default layout. It follows the topic's template, else the content type's starter page,
  // until one is picked here.
  const offered = startersFor(starters, template);
  const topicTemplate = (topicId: number | null, type: string) => {
    const offeredFor = (id: number | null | undefined) =>
      id != null && startersFor(starters, type).some((starter) => starter.id === id) ? id : null;
    return (
      offeredFor(topics?.topics.find((option) => option.id === topicId)?.template) ??
      offeredFor(defaultStarters[type])
    );
  };
  const [from, setFrom] = useState<number | null>(topicTemplate(guide, template));
  const [fromPicked, setFromPicked] = useState(false);
  // With a template: AI plans new sections in its layout, or only rewrites its text (§5).
  const [mode, setMode] = useState<'plan' | 'rewrite'>('plan');
  const [rewriteOthers, setRewriteOthers] = useState(true);
  const planning = from === null || mode === 'plan';
  const followTopic = (topicId: number | null, type: string) => {
    if (!fromPicked) setFrom(topicTemplate(topicId, type));
  };

  const [plan, setPlan] = useState<AiPagePlan | null>(null);
  const [edited, setEdited] = useState(false);
  const [confirmReplan, setConfirmReplan] = useState(false);
  const [sample, setSample] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<{ id: number; notes: string[] } | null>(null);

  // Each request gets a number; an answer to an older one (cancelled, replaced) is ignored.
  const request = useRef(0);
  const closed = useRef(false);
  const nextSectionId = useRef(0);

  const brief = { topic, audience, keywords, tone, template, guide };

  const close = () => {
    request.current++;
    closed.current = true;
    onClose();
  };

  const askForPlan = async () => {
    const mine = ++request.current;
    setPending(true);
    setError(null);
    setConfirmReplan(false);
    const result = await planPageWithAi(brief, { siteId: site.id }).catch(unreachable);
    if (mine !== request.current) return;
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setPlan(result.data);
    setSample(result.sample);
    setUsed(result.used);
    setModels(result.models);
    setEdited(false);
    setStep('plan');
  };

  /** From a template: AI rewrites its text, then the editor opens the new draft. */
  const fillTemplate = async () => {
    if (from === null) return;
    const mine = ++request.current;
    setPending(true);
    setError(null);
    const result = await fillTemplateWithAi({ siteId: site.id, folder, slug, from, brief }).catch(
      unreachable,
    );
    if (closed.current) {
      if (result.ok) router.refresh();
      return;
    }
    if (mine !== request.current) return;
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(editorHref(site.slug, result.data.id));
  };

  const write = async () => {
    if (!plan) return;
    const mine = ++request.current;
    setStep('writing');
    setError(null);
    const result = await createPageWithAi({
      siteId: site.id,
      folder,
      slug,
      brief,
      plan,
      from,
      rewriteOthers,
    }).catch(unreachable);
    // Closed while writing: the draft exists anyway, so the list shows it.
    if (closed.current) {
      if (result.ok) router.refresh();
      return;
    }
    if (mine !== request.current) return;
    if (!result.ok) {
      setStep('plan');
      setError(result.message);
      return;
    }
    if (result.data.skipped.length) {
      setSkipped({ id: result.data.id, notes: result.data.skipped });
      setStep('done');
      return;
    }
    router.push(editorHref(site.slug, result.data.id));
  };

  // ── Plan edits ──────────────────────────────────────────────────────────────────────────────

  const editPlan = (change: Partial<AiPagePlan>) => {
    setPlan((current) => (current ? { ...current, ...change } : current));
    setEdited(true);
  };
  const editSection = (id: string, change: Partial<AiPlannedSection>) =>
    editPlan({
      sections: plan!.sections.map((section) =>
        section.id === id ? { ...section, ...change } : section,
      ),
    });
  const moveSection = (index: number, by: -1 | 1) => {
    const sections = [...plan!.sections];
    const [moved] = sections.splice(index, 1);
    sections.splice(index + by, 0, moved!);
    editPlan({ sections });
  };
  const removeSection = (index: number) =>
    editPlan({ sections: plan!.sections.filter((_, at) => at !== index) });
  const addSection = () =>
    editPlan({
      sections: [
        ...plan!.sections,
        { id: `new-${++nextSectionId.current}`, kind: 'text', heading: '', notes: '' },
      ],
    });

  // ── Steps ───────────────────────────────────────────────────────────────────────────────────

  if (step === 'done' && skipped) {
    return (
      <Modal
        title="Draft created"
        onClose={close}
        onSubmit={() => router.push(editorHref(site.slug, skipped.id))}
        cancelLabel="Close"
        actions={
          <button type="submit" className={button({ variant: 'primary' })}>
            Open the draft
          </button>
        }
      >
        <p className="text-sm text-fg-muted">
          The draft is ready, but some parts could not be placed on this content type:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-fg-muted">
          {skipped.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </Modal>
    );
  }

  if (step === 'brief') {
    return (
      <Modal
        title="New page with AI"
        onClose={close}
        onSubmit={planning ? askForPlan : fillTemplate}
        actions={
          <button
            type="submit"
            disabled={pending || !aiTemplates.length}
            className={button({ variant: 'primary' })}
          >
            {planning
              ? pending
                ? 'Planning…'
                : 'Plan page'
              : pending
                ? 'Writing…'
                : 'Write draft from template'}
            {!pending && <Icon name="arrowRight" width={16} height={16} />}
          </button>
        }
      >
        <button
          type="button"
          onClick={() => onStartBlank({ name: topic, slug, template, folder })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-text hover:underline"
        >
          <Icon name="arrowLeft" width={16} height={16} /> Start blank instead
        </button>
        {aiTemplates.length === 0 ? (
          <FormError message="AI drafts Insurance guide and Carrier review pages, and neither can be created here." />
        ) : (
          <>
            <FormField
              label="What is the page about?"
              help="E.g. car insurance for new drivers in Texas"
            >
              <textarea
                required
                autoFocus
                rows={2}
                minLength={3}
                maxLength={200}
                className={FIELD}
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
              />
            </FormField>
            <FormField label="Who is it for?" help="Optional. E.g. first-time drivers, seniors">
              <input
                className={FIELD}
                maxLength={200}
                value={audience}
                onChange={(event) => setAudience(event.target.value)}
              />
            </FormField>
            <FormField
              label="Keywords"
              help="Optional, comma separated. The first one matters most."
            >
              <input
                className={FIELD}
                value={keywords}
                onChange={(event) => setKeywords(event.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Tone">
                <select
                  className={FIELD}
                  value={tone}
                  onChange={(event) => setTone(event.target.value as AiTone)}
                >
                  {AI_TONES.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Content type">
                <select
                  className={FIELD}
                  value={template}
                  onChange={(event) => {
                    setTemplate(event.target.value);
                    // Templates belong to one content type.
                    setFromPicked(false);
                    setFrom(topicTemplate(guide, event.target.value));
                  }}
                >
                  {aiTemplates.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <FormField label="Folder">
              <FolderSelect
                folders={folders}
                value={folder}
                onChange={(next) => {
                  setFolder(next);
                  if (!guidePicked) {
                    setGuide(folderTopic(next));
                    followTopic(folderTopic(next), template);
                  }
                }}
              />
            </FormField>
            <FormField
              label="Slug"
              help={
                slugAddress
                  ? `The last part of the address: ${slugAddress}.`
                  : 'Optional: the last part of the address. Left empty, it is made from the page name the AI suggests.'
              }
            >
              <input
                className={FIELD}
                value={slug}
                placeholder="made-from-the-page-name"
                spellCheck={false}
                autoCapitalize="none"
                onChange={(event) => setSlug(event.target.value)}
              />
            </FormField>
            {topics && topics.topics.length > 0 && (
              <FormField
                label="Topic"
                help="What the AI should know (Settings → AI knowledge). Starts as the folder’s topic."
              >
                <select
                  className={FIELD}
                  value={guide ?? ''}
                  onChange={(event) => {
                    const next = event.target.value ? Number(event.target.value) : null;
                    setGuidePicked(true);
                    setGuide(next);
                    followTopic(next, template);
                  }}
                >
                  <option value="">No topic</option>
                  {topics.topics.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            {offered.length > 0 && (
              <FormField
                label="Start from"
                help={
                  from === null
                    ? 'A Hero, then the sections AI plans (in an Article body for articles).'
                    : 'The template’s layout and blocks, copied for this page.'
                }
              >
                <select
                  className={FIELD}
                  value={from ?? ''}
                  onChange={(event) => {
                    setFromPicked(true);
                    setFrom(event.target.value ? Number(event.target.value) : null);
                  }}
                >
                  <option value="">Default layout</option>
                  {offered.map((starter) => (
                    <option key={starter.id} value={starter.id}>
                      Template: {starter.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            {from !== null && (
              <fieldset className="space-y-2 text-sm text-fg">
                <legend className="sr-only">How AI uses the template</legend>
                <label className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="ai-template-mode"
                    checked={mode === 'plan'}
                    onChange={() => setMode('plan')}
                    className="mt-0.5 size-4 accent-brand"
                  />
                  <span>
                    AI plans new sections in this layout
                    <span className="block text-xs text-fg-muted">
                      You review the plan; its sections replace the template’s sample sections.
                    </span>
                  </span>
                </label>
                {mode === 'plan' && (
                  <label className="ml-6 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rewriteOthers}
                      onChange={(event) => setRewriteOthers(event.target.checked)}
                      className="size-4 accent-brand"
                    />
                    Also rewrite the template’s other texts (CTAs, FAQs) for this topic
                  </label>
                )}
                <label className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="ai-template-mode"
                    checked={mode === 'rewrite'}
                    onChange={() => setMode('rewrite')}
                    className="mt-0.5 size-4 accent-brand"
                  />
                  <span>
                    Keep the template’s sections, rewrite the text only
                    <span className="block text-xs text-fg-muted">
                      Same sections and order; no plan to review.
                    </span>
                  </span>
                </label>
              </fieldset>
            )}
            {pending && (
              <Working
                text={
                  planning
                    ? 'Planning the page…'
                    : 'Rewriting the template for this page… Long templates take a minute.'
                }
              />
            )}
          </>
        )}
        <FormError message={error} />
      </Modal>
    );
  }

  // step === 'plan' or 'writing'
  const writing = step === 'writing';
  const sections = plan?.sections ?? [];
  return (
    <Modal
      title="Review the plan"
      size="lg"
      onClose={close}
      onSubmit={write}
      actions={
        <>
          <button
            type="button"
            disabled={writing}
            onClick={() => {
              request.current++;
              setPending(false);
              setError(null);
              setStep('brief');
            }}
            className={`${button({ variant: 'secondary' })} mr-auto`}
          >
            <Icon name="arrowLeft" width={16} height={16} /> Brief
          </button>
          <button
            type="button"
            disabled={writing || pending}
            onClick={() => (edited && !confirmReplan ? setConfirmReplan(true) : askForPlan())}
            className={button({ variant: 'secondary' })}
          >
            {pending ? 'Planning…' : confirmReplan ? 'Replace my edits' : 'Plan again'}
          </button>
          <button
            type="submit"
            disabled={writing || pending || !sections.length}
            className={button({ variant: 'primary' })}
          >
            {writing ? 'Writing…' : 'Write draft and open'}
            {!writing && <Icon name="arrowRight" width={16} height={16} />}
          </button>
        </>
      }
    >
      {sample && <SampleNote />}
      <AiUsed used={used} models={models} />
      {plan && (
        <fieldset disabled={writing} className="space-y-4">
          <FormField
            label="Page name"
            help={
              slugAddress
                ? `The address is ${slugAddress}, from the slug in the brief.`
                : 'The address is made from the name.'
            }
          >
            <input
              required
              className={FIELD}
              value={plan.name}
              onChange={(event) => editPlan({ name: event.target.value })}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Hero heading">
              <input
                className={FIELD}
                value={plan.heroHeading}
                onChange={(event) => editPlan({ heroHeading: event.target.value })}
              />
            </FormField>
            <FormField label="Hero subheading">
              <input
                className={FIELD}
                value={plan.heroSubheading}
                onChange={(event) => editPlan({ heroSubheading: event.target.value })}
              />
            </FormField>
          </div>

          <div className="space-y-3 rounded-lg border border-line p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Search</p>
            <label className="block">
              <span className="mb-1 flex items-center justify-between text-xs font-semibold text-fg-muted">
                SEO title <Count value={plan.metaTitle} max={META_TITLE_MAX} />
              </span>
              <input
                className={FIELD}
                value={plan.metaTitle}
                onChange={(event) => editPlan({ metaTitle: event.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-1 flex items-center justify-between text-xs font-semibold text-fg-muted">
                SEO description <Count value={plan.metaDescription} max={META_DESCRIPTION_MAX} />
              </span>
              <textarea
                rows={2}
                className={FIELD}
                value={plan.metaDescription}
                onChange={(event) => editPlan({ metaDescription: event.target.value })}
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-fg-muted">
              Sections <span className="font-normal text-fg-subtle">({sections.length})</span>
            </p>
            <ol className="space-y-2">
              {sections.map((section, index) => (
                <li
                  key={section.id}
                  className="flex gap-2 rounded-lg border border-line bg-sunken p-2"
                >
                  <span className="w-5 pt-1.5 text-right text-xs font-semibold text-fg-placeholder">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        required
                        aria-label={`Section ${index + 1} heading`}
                        placeholder="Heading"
                        className={`min-w-0 flex-1 ${FIELD_SM}`}
                        value={section.heading}
                        onChange={(event) =>
                          editSection(section.id, { heading: event.target.value })
                        }
                      />
                      <select
                        aria-label={`Section ${index + 1} kind`}
                        className={`w-36 shrink-0 ${FIELD_SM}`}
                        value={section.kind}
                        onChange={(event) =>
                          editSection(section.id, { kind: event.target.value as AiSectionKind })
                        }
                      >
                        {AI_SECTION_KINDS.map((kind) => (
                          <option key={kind} value={kind}>
                            {AI_SECTION_KIND_LABELS[kind]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      aria-label={`Section ${index + 1} notes`}
                      placeholder="What it should cover (optional)"
                      className={`${FIELD_SM} text-fg-muted`}
                      value={section.notes}
                      onChange={(event) => editSection(section.id, { notes: event.target.value })}
                    />
                  </div>
                  <div className="flex shrink-0 flex-col">
                    <button
                      type="button"
                      aria-label={`Move section ${index + 1} up`}
                      disabled={index === 0}
                      onClick={() => moveSection(index, -1)}
                      className={button({ variant: 'ghost', size: 'xs', icon: true })}
                    >
                      <Icon name="chevronUp" width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move section ${index + 1} down`}
                      disabled={index === sections.length - 1}
                      onClick={() => moveSection(index, 1)}
                      className={button({ variant: 'ghost', size: 'xs', icon: true })}
                    >
                      <Icon name="chevronDown" width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove section ${index + 1}`}
                      onClick={() => removeSection(index)}
                      className={`${button({ variant: 'ghost', size: 'xs', icon: true })} hover:text-danger-text`}
                    >
                      <Icon name="trash" width={16} height={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={addSection}
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-text hover:underline"
            >
              <Icon name="plus" width={16} height={16} /> Add section
            </button>
          </div>
        </fieldset>
      )}
      {writing && <Working text={`Writing ${sections.length} sections…`} />}
      {!writing && (
        <p className="text-xs text-fg-subtle">
          The page is created as a draft. Nothing is published.
        </p>
      )}
      <FormError message={error} />
    </Modal>
  );
}
