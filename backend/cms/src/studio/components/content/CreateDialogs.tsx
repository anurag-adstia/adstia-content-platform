'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  createAuthor,
  createFolder,
  createPage,
  type CreateResult,
} from '@/studio/content-actions';
import { editorHref } from '@/studio/lib/content';
import {
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';

import { FolderSelect, type FolderOption } from './FolderSelect';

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

/** Create new → Page: name, template, folder; then the editor opens (studio-admin.md §5). */
export function CreatePageDialog({
  site,
  templates,
  initialTemplate,
  folders,
  folder: initialFolder,
  onClose,
}: {
  site: { id: number; slug: string };
  templates: { value: string; label: string }[];
  /** The content type selected at first (Insurance guide; see newPageTemplates). */
  initialTemplate: string;
  folders: FolderOption[];
  folder: number | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [template, setTemplate] = useState(initialTemplate);
  const [folder, setFolder] = useState(initialFolder);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = fieldsOf(failure);

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await createPage({ siteId: site.id, name, template, folder }).catch(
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
          onChange={(event) => setTemplate(event.target.value)}
        >
          {templates.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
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
