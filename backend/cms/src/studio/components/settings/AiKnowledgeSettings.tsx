'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  deleteAiDocument,
  deleteAiTopic,
  saveAiTopic,
  type AiTopicResult,
} from '@/studio/ai-knowledge-actions';
import {
  DANGER_BUTTON,
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';
import { sendUpload } from '@/studio/lib/uploads';
import { Icon } from '@/studio/components/shell/icons';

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
  documents?: number[];
}

/** A reference document (§3.3) as the settings list shows it. */
export interface AiDocumentRow {
  id: number;
  title: string;
  status: 'ready' | 'no-text' | 'failed';
  pages: number;
  characters: number;
  preview: string;
}

export interface FolderRow {
  id: number;
  name: string;
  path: string;
}

const INSTRUCTIONS_MAX = 8000;
const EXAMPLES_MAX = 3;
const DOCUMENT_MAX_BYTES = 20 * 1024 * 1024;
const DOCUMENT_ACCEPT = '.pdf,.txt,.md,application/pdf,text/plain,text/markdown';

const STATUS_TEXT: Record<AiDocumentRow['status'], string> = {
  ready: 'Ready',
  'no-text': 'No text found: a scanned PDF? The AI cannot use it.',
  failed: 'The text could not be read. The AI cannot use it.',
};

const SECONDARY_BUTTON =
  'rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-fg-muted hover:bg-slate-50';

export function AiKnowledgeSettings({
  siteId,
  writingGuide,
  writingGuideHref,
  topics,
  folders,
  pages,
  templates,
  documents,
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
  /** Its reference documents (§3.3). */
  documents: AiDocumentRow[];
}) {
  const [editing, setEditing] = useState<AiTopicRow | 'new' | null>(null);
  const folderName = new Map(folders.map((folder) => [folder.id, folder.path || folder.name]));

  return (
    <div className="space-y-10">
      <p className="max-w-2xl text-sm text-fg-muted">
        What the studio’s AI should know about this site. It is sent with every AI request: New page
        with AI, ✨ on a field and the AI tab. The AI still writes text only; your blocks and
        templates decide the layout.
      </p>

      <section aria-labelledby="writing-guide">
        <div className="flex items-center justify-between gap-4">
          <h2 id="writing-guide" className="text-lg font-semibold text-fg">
            Site writing guide
          </h2>
          <Link href={writingGuideHref} className={SECONDARY_BUTTON}>
            {writingGuide ? 'Edit' : 'Write the guide'}
          </Link>
        </div>
        <p className="mt-1 text-sm text-fg-subtle">
          Brand, audience, call to action, claims to avoid, disclaimers. For every page on the site.
          Edited in Navigation &amp; tracking → AI tab; the published text is used.
        </p>
        {writingGuide ? (
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-md border border-line bg-sunken p-3 font-sans text-sm text-fg-muted">
            {writingGuide}
          </pre>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-line-strong p-3 text-sm text-fg-subtle">
            No writing guide yet.
          </p>
        )}
      </section>

      <section aria-labelledby="ai-topics">
        <div className="flex items-center justify-between gap-4">
          <h2 id="ai-topics" className="text-lg font-semibold text-fg">
            Topics <span className="font-normal text-fg-subtle">· {topics.length}</span>
          </h2>
          <button type="button" className={PRIMARY_BUTTON} onClick={() => setEditing('new')}>
            <Icon name="plus" width={16} height={16} /> Add topic
          </button>
        </div>
        <p className="mt-1 text-sm text-fg-subtle">
          One per insurance type (Car, Health, Pet…). A page uses the topic set in its Config tab,
          else the topic of its folder.
        </p>
        {topics.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-line-strong p-3 text-sm text-fg-subtle">
            No topics yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line">
            {topics.map((topic) => (
              <li key={topic.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-fg">{topic.name}</p>
                  <p className="mt-0.5 text-xs text-fg-subtle">
                    {topic.folders.length
                      ? `Folders: ${topic.folders.map((id) => folderName.get(id) ?? `#${id}`).join(', ')}`
                      : 'No folders: only pages that pick it'}
                    {' · '}
                    {topic.template ? 'Template · ' : ''}
                    {topic.documents?.length
                      ? `${topic.documents.length} document${topic.documents.length === 1 ? '' : 's'} · `
                      : ''}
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
                  <Icon name="pencil" width={16} height={16} /> Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <DocumentsSection siteId={siteId} documents={documents} topics={topics} />

      {editing && (
        <TopicDialog
          siteId={siteId}
          topic={editing === 'new' ? null : editing}
          folders={folders}
          pages={pages}
          templates={templates}
          documents={documents}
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
  documents,
  onClose,
}: {
  siteId: number;
  topic: AiTopicRow | null;
  folders: FolderRow[];
  pages: FolderRow[];
  templates: FolderRow[];
  documents: AiDocumentRow[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(topic?.name ?? '');
  const [instructions, setInstructions] = useState(topic?.instructions ?? '');
  const [chosen, setChosen] = useState<Set<number>>(new Set(topic?.folders ?? []));
  const [examples, setExamples] = useState<number[]>(topic?.examples ?? []);
  const [pageSearch, setPageSearch] = useState('');
  const [template, setTemplate] = useState<number | null>(topic?.template ?? null);
  const [linked, setLinked] = useState<Set<number>>(new Set(topic?.documents ?? []));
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
        documents: [...linked],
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
        <span className="text-xs text-fg-subtle">
          {instructions.length.toLocaleString('en-US')} / {INSTRUCTIONS_MAX.toLocaleString('en-US')}
        </span>
      </FormField>
      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-fg-muted">Folders</legend>
        <p className="text-xs text-fg-subtle">
          Pages in these folders and their sub-folders use this topic.
        </p>
        {folders.length === 0 ? (
          <p className="mt-2 text-sm text-fg-subtle">This site has no folders.</p>
        ) : (
          <div className="mt-2 max-h-48 space-y-1 overflow-auto rounded-md border border-line p-2">
            {folders.map((folder) => (
              <label key={folder.id} className="flex items-center gap-2 text-sm text-fg-muted">
                <input
                  type="checkbox"
                  checked={chosen.has(folder.id)}
                  onChange={() => toggle(folder.id)}
                />
                <span>{folder.name}</span>
                <span className="font-mono text-xs text-fg-placeholder">{folder.path}</span>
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
      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-fg-muted">Documents</legend>
        <p className="text-xs text-fg-subtle">
          Facts the AI may draw on for this topic: the parts that match each request are sent.
        </p>
        {documents.length === 0 ? (
          <p className="mt-2 text-sm text-fg-subtle">
            No documents yet: upload them under Documents on this page.
          </p>
        ) : (
          <div className="mt-2 max-h-40 space-y-1 overflow-auto rounded-md border border-line p-2">
            {documents.map((doc) => (
              <label key={doc.id} className="flex min-w-0 items-center gap-2 text-sm text-fg-muted">
                <input
                  type="checkbox"
                  checked={linked.has(doc.id)}
                  onChange={() =>
                    setLinked((current) => {
                      const next = new Set(current);
                      if (next.has(doc.id)) next.delete(doc.id);
                      else next.add(doc.id);
                      return next;
                    })
                  }
                />
                <span className="truncate">{doc.title}</span>
                {doc.status !== 'ready' && (
                  <span className="shrink-0 text-xs text-warning-text">not usable</span>
                )}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      {confirmDelete && (
        <p className="text-sm text-danger-text">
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
      <legend className="text-sm font-medium text-fg-muted">Example pages</legend>
      <p className="text-xs text-fg-subtle">
        Up to {EXAMPLES_MAX} of your best pages on this topic. The AI follows their tone, depth and
        structure; it does not copy them.
      </p>
      {chosen.length > 0 && (
        <ul className="mt-2 space-y-1">
          {chosen.map((id) => (
            <li
              key={id}
              className="flex items-center justify-between gap-2 rounded-md bg-sunken px-2 py-1 text-sm"
            >
              <span className="min-w-0 flex-1 truncate">
                {byId.get(id)?.name ?? `Page ${id}`}{' '}
                <span className="font-mono text-xs text-fg-placeholder">{byId.get(id)?.path}</span>
              </span>
              <button
                type="button"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-danger-soft hover:text-danger-text"
                aria-label={`Remove example ${byId.get(id)?.name ?? id}`}
                title="Remove"
                onClick={() => onChange(chosen.filter((other) => other !== id))}
              >
                <Icon name="close" width={14} height={14} />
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
        <ul className="mt-1 max-h-48 overflow-auto rounded-md border border-line">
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
                {page.name}{' '}
                <span className="font-mono text-xs text-fg-placeholder">{page.path}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

/**
 * Documents (§3.3): PDFs and text files the AI may draw facts from. They are uploaded to
 * Payload's own endpoint, which reads their text; a topic lists the ones it uses.
 */
function DocumentsSection({
  siteId,
  documents,
  topics,
}: {
  siteId: number;
  documents: AiDocumentRow[];
  topics: AiTopicRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);

  const usedBy = (id: number) =>
    topics.filter((topic) => topic.documents?.includes(id)).map((topic) => topic.name);

  const upload = async (file: File | undefined) => {
    setMessage(null);
    if (!file) return;
    if (file.size === 0) return setMessage('This file is empty.');
    if (file.size > DOCUMENT_MAX_BYTES) return setMessage('The file is larger than 20 MB.');
    if (!/\.(pdf|txt|md)$/i.test(file.name)) return setMessage('Use a PDF, .txt or .md file.');
    setBusy(true);
    const body = new FormData();
    body.append('file', file, file.name);
    body.append('_payload', JSON.stringify({ site: siteId }));
    const outcome = await sendUpload('/api/ai-documents?depth=0', {
      method: 'POST',
      body,
      credentials: 'same-origin',
    });
    setBusy(false);
    if (!outcome.ok) {
      setMessage(
        outcome.message === 'You may not upload files to this site.'
          ? 'Only site admins can upload documents.'
          : outcome.message,
      );
      return;
    }
    const status = outcome.doc.status;
    if (status !== 'ready') {
      setMessage(`${file.name}: ${STATUS_TEXT[status === 'no-text' ? 'no-text' : 'failed']}`);
    }
    router.refresh();
  };

  const remove = async (id: number) => {
    setBusy(true);
    setMessage(null);
    const result = await deleteAiDocument(id).catch((): AiTopicResult => ({
      ok: false,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    setBusy(false);
    setConfirming(null);
    if (!result.ok) return setMessage(result.message);
    router.refresh();
  };

  return (
    <section aria-labelledby="ai-documents">
      <div className="flex items-center justify-between gap-4">
        <h2 id="ai-documents" className="text-lg font-semibold text-fg">
          Documents <span className="font-normal text-fg-subtle">· {documents.length}</span>
        </h2>
        <label
          className={`${PRIMARY_BUTTON} cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}
        >
          {busy ? 'Working…' : 'Upload document'}
          <input
            type="file"
            accept={DOCUMENT_ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void upload(file);
            }}
          />
        </label>
      </div>
      <p className="mt-1 text-sm text-fg-subtle">
        Plan brochures, rate sheets, carrier guides (PDF, .txt or .md, up to 20 MB). Add them to a
        topic; the AI gets the parts that match what it is writing and treats them as facts, not
        instructions. Scanned PDFs have no text and cannot be used.
      </p>
      {message && (
        <p role="alert" className="mt-2 text-sm text-danger-text">
          {message}
        </p>
      )}
      {documents.length === 0 ? (
        <p className="mt-3 rounded-md border border-dashed border-line-strong p-3 text-sm text-fg-subtle">
          No documents yet.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line">
          {documents.map((doc) => {
            const topicsUsing = usedBy(doc.id);
            return (
              <li key={doc.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">{doc.title}</p>
                  <p
                    className={`mt-0.5 text-xs ${doc.status === 'ready' ? 'text-fg-subtle' : 'text-warning-text'}`}
                  >
                    {doc.status === 'ready'
                      ? `${doc.pages} page${doc.pages === 1 ? '' : 's'} · ${doc.characters.toLocaleString('en-US')} characters`
                      : STATUS_TEXT[doc.status]}
                    {' · '}
                    {topicsUsing.length ? `Topics: ${topicsUsing.join(', ')}` : 'In no topic yet'}
                  </p>
                  {doc.preview && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-fg-subtle">Text read</summary>
                      <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap rounded bg-sunken p-2 text-xs text-fg-muted">
                        {doc.preview}
                      </p>
                    </details>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className={confirming === doc.id ? DANGER_BUTTON : SECONDARY_BUTTON}
                  aria-label={
                    confirming === doc.id ? `Delete for good: ${doc.title}` : `Delete ${doc.title}`
                  }
                  onClick={() => (confirming === doc.id ? remove(doc.id) : setConfirming(doc.id))}
                >
                  <Icon name="trash" width={16} height={16} />
                  {confirming === doc.id ? 'Delete for good' : 'Delete'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
