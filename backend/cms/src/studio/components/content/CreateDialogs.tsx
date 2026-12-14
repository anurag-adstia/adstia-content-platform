'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  createAuthor,
  createFolder,
  createPage,
  type CreateResult,
} from '@/studio/content-actions';
import { editorHref, startersFor, type PageStarter } from '@/studio/lib/content';
import {
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';

import { FolderSelect, type FolderOption } from './FolderSelect';
import { AiIcon } from '@/studio/components/shell/icons';
import { AI_SOFT, AI_TAG, cx } from '@/studio/components/ui';

type Failure = Extract<CreateResult, { ok: false }>;
const UNREACHABLE: Failure = {
  ok: false,
  message: 'The CMS cannot be reached. Try again.',
  fieldErrors: [],
};

const fieldsOf = (failure: Failure | null) =>
  Object.fromEntries(
    (failure?.fieldErrors ?? []).map((field) => [field.path.split('.')[0]!, field.message]),
  );

/**
 * Create new → Page: name, content type, start from (blank or a page template, §17), folder;
 * then the editor opens (studio-admin.md §5).
 */
export function CreatePageDialog({
  site,
  templates,
  initialTemplate,
  starters = [],
  defaultStarters = {},
  folders,
  folder: initialFolder,
  initialName = '',
  onClose,
  onStartAi,
}: {
  site: { id: number; slug: string };
  templates: { value: string; label: string }[];
  /** The content type selected at first (Insurance guide; see newPageTemplates). */
  initialTemplate: string;
  /** Pages marked "Use as a template"; those of the chosen content type are offered. */
  starters?: PageStarter[];
  /** Per content type, the template picked at first (the page type's starter page). */
  defaultStarters?: Record<string, number>;
  folders: FolderOption[];
  folder: number | null;
  /** Typed in the AI dialog before "Start blank instead". */
  initialName?: string;
  onClose: () => void;
  /** Shown when STUDIO_AI is on: switches to New page with AI, with what is typed here. */
  onStartAi?: (draft: { name: string; template: string; folder: number | null }) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [template, setTemplate] = useState(initialTemplate);
  const [folder, setFolder] = useState(initialFolder);
  // The template page to copy; null for a blank page. On a change of content type, the new
  // type's starter page (when it is still a template), else blank.
  const starterFor = (type: string) => {
    const id = defaultStarters[type];
    return id !== undefined && startersFor(starters, type).some((starter) => starter.id === id)
      ? id
      : null;
  };
  const [from, setFrom] = useState<number | null>(() => starterFor(initialTemplate));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = fieldsOf(failure);
  const offered = startersFor(starters, template);

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await createPage({ siteId: site.id, name, template, folder, from }).catch(
      () => UNREACHABLE,
    );
    if (result.ok) {
      // The folder is put right by the editor's address (it redirects to the page's folder).
      router.push(editorHref(site.slug, result.id));
      return;
    }
    setPending(false);
    setFailure(result);
  };

  return (
    <Modal
      title="New page"
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Creating…' : 'Create and edit'}
        </button>
      }
    >
      {onStartAi && from === null && (
        <button
          type="button"
          onClick={() => onStartAi({ name, template, folder })}
          className={cx(AI_SOFT, 'w-full gap-3 px-3 py-2.5 text-left text-sm')}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface shadow-xs">
            <AiIcon width={18} height={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <strong className="font-semibold">Start with AI instead</strong>
              <span className={AI_TAG}>AI</span>
            </span>
            <span className="block text-xs font-normal text-fg-muted">
              Describe the page; review a plan; get a filled-in draft.
            </span>
          </span>
        </button>
      )}
      <FormField label="Name" error={fields.name} help="The address is made from the name.">
        <input
          required
          autoFocus
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField label="Content type" error={fields.template}>
        <select
          className={FORM_INPUT}
          value={template}
          onChange={(event) => {
            setTemplate(event.target.value);
            setFrom(starterFor(event.target.value));
          }}
        >
          {templates.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField
        label="Start from"
        error={fields.from}
        help={
          offered.length
            ? 'A template gives the new page a copy of its blocks and content, as a draft.'
            : 'No templates of this content type yet. Mark a page "Use as a template" in its Config tab.'
        }
      >
        <select
          className={FORM_INPUT}
          value={from ?? ''}
          disabled={!offered.length}
          onChange={(event) => setFrom(event.target.value ? Number(event.target.value) : null)}
        >
          <option value="">Blank page</option>
          {offered.map((starter) => (
            <option key={starter.id} value={starter.id}>
              {starter.name}
              {starter.path ? ` (${starter.path})` : ''}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Folder" error={fields.folder ?? fields.slug ?? fields.path}>
        <FolderSelect folders={folders} value={folder} onChange={setFolder} />
      </FormField>
      {Object.keys(fields).length === 0 && <FormError message={failure?.message ?? null} />}
    </Modal>
  );
}

/** Create new, in the Authors folder → Author: a name; then the editor opens. */
export function CreateAuthorDialog({
  site,
  onClose,
}: {
  site: { id: number; slug: string };
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = fieldsOf(failure);

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await createAuthor({ siteId: site.id, name }).catch(() => UNREACHABLE);
    if (result.ok) {
      router.push(editorHref(site.slug, result.id, null, 'authors'));
      return;
    }
    setPending(false);
    setFailure(result);
  };

  return (
    <Modal
      title="New author"
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Creating…' : 'Create and edit'}
        </button>
      }
    >
      <FormField
        label="Name"
        error={fields.name ?? fields.slug ?? fields.path}
        help="Their page's address is made from the name: /authors/<name>."
      >
        <input
          required
          autoFocus
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      {Object.keys(fields).length === 0 && <FormError message={failure?.message ?? null} />}
    </Modal>
  );
}

/** Create new → Folder: name, parent; then the list shows it. */
export function CreateFolderDialog({
  site,
  folders,
  parent: initialParent,
  onClose,
}: {
  site: { id: number; slug: string };
  folders: FolderOption[];
  parent: number | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [parent, setParent] = useState(initialParent);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = fieldsOf(failure);

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await createFolder({ siteId: site.id, name, parent }).catch(() => UNREACHABLE);
    setPending(false);
    if (result.ok) {
      onClose();
      router.refresh();
      return;
    }
    setFailure(result);
  };

  return (
    <Modal
      title="New folder"
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Creating…' : 'Create folder'}
        </button>
      }
    >
      <FormField
        label="Name"
        error={fields.name ?? fields.slug ?? fields.path}
        help="Pages in the folder get its name in their address."
      >
        <input
          required
          autoFocus
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField label="Inside" error={fields.parent}>
        <FolderSelect folders={folders} value={parent} onChange={setParent} />
      </FormField>
      {Object.keys(fields).length === 0 && <FormError message={failure?.message ?? null} />}
    </Modal>
  );
}
