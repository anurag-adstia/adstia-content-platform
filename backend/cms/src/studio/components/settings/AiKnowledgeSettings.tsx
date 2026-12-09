'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { deleteAiTopic, saveAiTopic, type AiTopicResult } from '@/studio/ai-knowledge-actions';
import {
  DANGER_BUTTON,
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';

/**
 * Settings → AI knowledge (studio-ai-knowledge.md §3, §7): the site writing guide (edited in
 * the site's settings document, AI tab) and the AI topics, one per insurance type.
 */

export interface AiTopicRow {
  id: number;
  name: string;
  instructions: string;
  folders: number[];
  examples?: number[];
  template?: number | null;
}

export interface FolderRow {
  id: number;
  name: string;
  path: string;
}

const INSTRUCTIONS_MAX = 8000;
const EXAMPLES_MAX = 3;

const SECONDARY_BUTTON =
  'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50';

export function AiKnowledgeSettings({
  siteId,
  writingGuide,
  writingGuideHref,
  topics,
  folders,
  pages,
  templates,
}: {
  siteId: number;
  writingGuide: string;
  writingGuideHref: string;
  topics: AiTopicRow[];
  folders: FolderRow[];
  /** The site's article pages, to pick examples from. */
  pages: FolderRow[];
  /** Its pages marked "Use as a template" (§5). */
  templates: FolderRow[];
}) {
  const [editing, setEditing] = useState<AiTopicRow | 'new' | null>(null);
  const folderName = new Map(folders.map((folder) => [folder.id, folder.path || folder.name]));

  return (
    <div className="space-y-10">
      <p className="max-w-2xl text-sm text-slate-600">
        What the studio’s AI should know about this site. It is sent with every AI request: New page
        with AI, ✨ on a field and the AI tab. The AI still writes text only; your blocks and
        templates decide the layout.
      </p>

      <section aria-labelledby="writing-guide">
        <div className="flex items-center justify-between gap-4">
          <h2 id="writing-guide" className="text-lg font-semibold text-slate-900">
            Site writing guide
          </h2>
          <Link href={writingGuideHref} className={SECONDARY_BUTTON}>
            {writingGuide ? 'Edit' : 'Write the guide'}
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Brand, audience, call to action, claims to avoid, disclaimers. For every page on the site.
          Edited in Navigation &amp; tracking → AI tab; the published text is used.
        </p>
        {writingGuide ? (
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-3 font-sans text-sm text-slate-700">
            {writingGuide}
          </pre>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-slate-300 p-3 text-sm text-slate-500">
            No writing guide yet.
          </p>
        )}
      </section>

      <section aria-labelledby="ai-topics">
        <div className="flex items-center justify-between gap-4">
          <h2 id="ai-topics" className="text-lg font-semibold text-slate-900">
            Topics <span className="font-normal text-slate-500">· {topics.length}</span>
          </h2>
          <button type="button" className={PRIMARY_BUTTON} onClick={() => setEditing('new')}>
            Add topic
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          One per insurance type (Car, Health, Pet…). A page uses the topic set in its Config tab,
          else the topic of its folder.
        </p>
        {topics.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-slate-300 p-3 text-sm text-slate-500">
            No topics yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-md border border-slate-200">
            {topics.map((topic) => (
              <li key={topic.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{topic.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {topic.folders.length
                      ? `Folders: ${topic.folders.map((id) => folderName.get(id) ?? `#${id}`).join(', ')}`
                      : 'No folders: only pages that pick it'}
                    {' · '}
                    {topic.template ? 'Template · ' : ''}
                    {topic.examples?.length
                      ? `${topic.examples.length} example page${topic.examples.length === 1 ? '' : 's'} · `
                      : ''}
                    {topic.instructions
                      ? `${topic.instructions.length.toLocaleString('en-US')} characters`
                      : 'No instructions'}
                  </p>
                </div>
                <button
                  type="button"
                  className={SECONDARY_BUTTON}
                  aria-label={`Edit ${topic.name}`}
                  onClick={() => setEditing(topic)}
                >
                  Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && (
        <TopicDialog
          siteId={siteId}
          topic={editing === 'new' ? null : editing}
          folders={folders}
          pages={pages}
          templates={templates}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function TopicDialog({
  siteId,
  topic,
  folders,
  pages,
  templates,
  onClose,
}: {
  siteId: number;
  topic: AiTopicRow | null;
  folders: FolderRow[];
  pages: FolderRow[];
  templates: FolderRow[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(topic?.name ?? '');
  const [instructions, setInstructions] = useState(topic?.instructions ?? '');
  const [chosen, setChosen] = useState<Set<number>>(new Set(topic?.folders ?? []));
  const [examples, setExamples] = useState<number[]>(topic?.examples ?? []);
  const [pageSearch, setPageSearch] = useState('');
  const [template, setTemplate] = useState<number | null>(topic?.template ?? null);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [result, setResult] = useState<AiTopicResult | null>(null);

  const finish = async (outcome: Promise<AiTopicResult>) => {
    setPending(true);
    setResult(null);
    const done = await outcome.catch((): AiTopicResult => ({
      ok: false,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    setPending(false);
    if (!done.ok) {
      setResult(done);
      return;
    }
    onClose();
    router.refresh();
  };

  const save = () =>
    finish(
      saveAiTopic(siteId, topic?.id ?? null, {
        name,
        instructions,
        folders: [...chosen],
        examples,
        template,
      }),
    );

  const toggle = (id: number) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const fieldError = (path: string) =>
    result && !result.ok ? result.fieldErrors.find((error) => error.path === path)?.message : '';

  return (
    <Modal
      title={topic ? `Edit topic: ${topic.name}` : 'Add topic'}
      size="lg"
      onClose={onClose}
      onSubmit={save}
      actions={
        <>
          {topic && (
            <button
              type="button"
              disabled={pending}
              className={`${DANGER_BUTTON} mr-auto`}
              onClick={() =>
                confirmDelete ? finish(deleteAiTopic(topic.id)) : setConfirmDelete(true)
              }
            >
              {confirmDelete ? 'Delete for good' : 'Delete'}
            </button>
          )}
          <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
            {pending ? 'Saving…' : 'Save topic'}
          </button>
        </>
      }
    >
      <FormField label="Name" help="E.g. Car insurance">
        <input
          required
          autoFocus
          maxLength={80}
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      {fieldError('name') && <FormError message={fieldError('name') ?? null} />}
      <FormField
        label="Instructions for the AI"
        help="What these pages must cover, key facts, wording to use or avoid, required disclaimers."
      >
        <textarea
          rows={8}
          maxLength={INSTRUCTIONS_MAX}
          className={FORM_INPUT}
          value={instructions}
          placeholder={
            'Cover: liability vs. full coverage, state minimums, discounts, how to file a claim.\nAlways say rates vary by driver, vehicle and state.\nAvoid: "cheapest", guaranteed savings.'
          }
          onChange={(event) => setInstructions(event.target.value)}
        />
        <span className="text-xs text-slate-500">
          {instructions.length.toLocaleString('en-US')} / {INSTRUCTIONS_MAX.toLocaleString('en-US')}
        </span>
      </FormField>
      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-slate-700">Folders</legend>
        <p className="text-xs text-slate-500">
          Pages in these folders and their sub-folders use this topic.
        </p>
        {folders.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">This site has no folders.</p>
        ) : (
          <div className="mt-2 max-h-48 space-y-1 overflow-auto rounded-md border border-slate-200 p-2">
            {folders.map((folder) => (
              <label key={folder.id} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={chosen.has(folder.id)}
                  onChange={() => toggle(folder.id)}
                />
                <span>{folder.name}</span>
                <span className="font-mono text-xs text-slate-400">{folder.path}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <FormField
        label="Template"
        help={
          templates.length
            ? 'New AI pages on this topic start as a copy of it: same blocks and layout, text rewritten.'
            : 'No pages are marked “Use as a template” yet (a page’s Config tab).'
        }
      >
        <select
          className={FORM_INPUT}
          value={template ?? ''}
          disabled={!templates.length}
          onChange={(event) => setTemplate(event.target.value ? Number(event.target.value) : null)}
        >
          <option value="">None: AI plans the sections</option>
          {templates.map((page) => (
            <option key={page.id} value={page.id}>
              {page.name}
            </option>
          ))}
        </select>
      </FormField>
      <ExamplePicker
        pages={pages}
        chosen={examples}
        search={pageSearch}
        onSearch={setPageSearch}
        onChange={setExamples}
      />
      {fieldError('examples') && <FormError message={fieldError('examples') ?? null} />}
      {confirmDelete && (
        <p className="text-sm text-red-700">
          Pages that picked this topic go back to their folder’s topic.
        </p>
      )}
      <FormError
        message={result && !result.ok && !result.fieldErrors.length ? result.message : null}
      />
    </Modal>
  );
}

/** Up to three example pages (§4.3): the chosen ones, then a search over the site's pages. */
function ExamplePicker({
  pages,
  chosen,
  search,
  onSearch,
  onChange,
}: {
  pages: FolderRow[];
  chosen: number[];
  search: string;
  onSearch: (search: string) => void;
  onChange: (chosen: number[]) => void;
}) {
  const byId = new Map(pages.map((page) => [page.id, page]));
  const q = search.trim().toLowerCase();
  const found = q
    ? pages
        .filter(
          (page) =>
            !chosen.includes(page.id) &&
            (page.name.toLowerCase().includes(q) || page.path.toLowerCase().includes(q)),
        )
        .slice(0, 8)
    : [];
  const full = chosen.length >= EXAMPLES_MAX;
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-slate-700">Example pages</legend>
      <p className="text-xs text-slate-500">
        Up to {EXAMPLES_MAX} of your best pages on this topic. The AI follows their tone, depth and
        structure; it does not copy them.
      </p>
      {chosen.length > 0 && (
        <ul className="mt-2 space-y-1">
          {chosen.map((id) => (
            <li
              key={id}
              className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1 text-sm"
            >
              <span className="min-w-0 flex-1 truncate">
                {byId.get(id)?.name ?? `Page ${id}`}{' '}
                <span className="font-mono text-xs text-slate-400">{byId.get(id)?.path}</span>
              </span>
              <button
                type="button"
                className="shrink-0 text-xs font-medium text-slate-500 hover:text-red-700"
                aria-label={`Remove example ${byId.get(id)?.name ?? id}`}
                onClick={() => onChange(chosen.filter((other) => other !== id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="search"
        aria-label="Find an example page"
        disabled={full}
        placeholder={full ? `${EXAMPLES_MAX} chosen` : 'Find a page by name or address…'}
        className={`mt-2 ${FORM_INPUT}`}
        value={search}
        onChange={(event) => onSearch(event.target.value)}
      />
      {found.length > 0 && (
        <ul className="mt-1 max-h-48 overflow-auto rounded-md border border-slate-200">
          {found.map((page) => (
            <li key={page.id}>
              <button
                type="button"
                className="block w-full truncate px-2 py-1.5 text-left text-sm hover:bg-teal-50"
                onClick={() => {
                  onChange([...chosen, page.id]);
                  onSearch('');
                }}
              >
                {page.name} <span className="font-mono text-xs text-slate-400">{page.path}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
