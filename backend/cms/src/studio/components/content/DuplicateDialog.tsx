'use client';

import { useState } from 'react';

import { duplicateItem } from '@/studio/content-actions';
import type { DuplicateResult } from '@/studio/lib/duplicate';
import {
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';

import { FolderSelect, type FolderOption } from './FolderSelect';

type Failure = Extract<DuplicateResult, { ok: false }>;
export type Duplicated = Extract<DuplicateResult, { ok: true }>;

export interface DuplicateSource {
  collection: 'pages' | 'folders';
  id: number;
  name: string;
  slug: string | null;
  /** The folder it is in now, which the copy goes to unless another is chosen. */
  folder: number | null;
}

/**
 * Duplicate (studio-admin.md §16): name, slug and target folder of the copy. A page is copied as
 * a draft; a folder with its subfolders and pages, all as drafts.
 */
export function DuplicateDialog({
  siteId,
  source,
  folders,
  onDone,
  onClose,
}: {
  siteId: number;
  source: DuplicateSource;
  folders: FolderOption[];
  onDone: (result: Duplicated) => void;
  onClose: () => void;
}) {
  const isFolder = source.collection === 'folders';
  const [name, setName] = useState(source.name);
  // Same folder, same slug would be the same address: start from one that is free.
  const [slug, setSlug] = useState(source.slug ? `${source.slug}-copy` : '');
  const [folder, setFolder] = useState(source.folder);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = Object.fromEntries(
    (failure?.fieldErrors ?? []).map((field) => [field.path.split('.')[0]!, field.message]),
  );
  const ownPath = folders.find((option) => option.id === source.id)?.path;

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await duplicateItem({
      siteId,
      item: { collection: source.collection, id: source.id },
      name,
      slug,
      folder,
    }).catch((): Failure => ({
      ok: false,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    if (result.ok) return onDone(result);
    setPending(false);
    setFailure(result);
  };

  const shown = new Set(['name', 'slug', 'path', 'folder', 'parent']);
  const unplaced = Object.keys(fields).every((key) => !shown.has(key));

  return (
    <Modal
      title={`Duplicate ${isFolder ? 'the folder' : ''} ${source.name}`.replace(/\s+/g, ' ')}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Duplicating…' : 'Duplicate'}
        </button>
      }
    >
      <FormField label="Name" error={fields.name}>
        <input
          required
          autoFocus
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField
        label="Slug"
        error={fields.slug ?? fields.path}
        help="The last part of the address. Left empty, it is made from the name."
      >
        <input
          className={FORM_INPUT}
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
        />
      </FormField>
      <FormField label="Target folder" error={fields.folder ?? fields.parent}>
        <FolderSelect
          folders={folders}
          value={folder}
          onChange={setFolder}
          exclude={isFolder && ownPath ? [ownPath] : []}
        />
      </FormField>
      <p className="text-sm text-slate-600">
        {isFolder
          ? 'Its subfolders and pages are copied too, as drafts, keeping their names and slugs. Nothing goes live until it is published.'
          : 'The copy is a draft of the latest version, including unpublished changes. It goes live when it is published.'}
      </p>
      {unplaced && <FormError message={failure?.message ?? null} />}
    </Modal>
  );
}
