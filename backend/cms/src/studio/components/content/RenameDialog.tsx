'use client';

import type { ContentStatus } from '@adstia/sdk';
import { useState } from 'react';

import { joinPath, slugify } from '@/lib/paths';
import { renameItem } from '@/studio/content-actions';
import type { RenameResult } from '@/studio/lib/rename';
import {
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';
import { Icon } from '@/studio/components/shell/icons';

type Failure = Extract<RenameResult, { ok: false }>;
export type Renamed = Extract<RenameResult, { ok: true }>;

export interface RenameSource {
  collection: 'pages' | 'folders';
  id: number;
  name: string;
  slug: string | null;
  path: string | null;
  /** Pages only: whether it is on the site (a new slug then leaves a redirect). */
  status?: ContentStatus;
}

/** The address with its last part replaced by `slug`. Pure. */
export function renamedPath(path: string | null, slug: string): string | null {
  if (!path || !slug) return null;
  return joinPath(path.slice(0, path.lastIndexOf('/')) || null, slug);
}

/**
 * Rename (studio-admin.md §29): a page's or folder's name, and its slug. The slug stays as it is
 * unless it is edited, or made again from the new name, so a live address never changes by
 * accident.
 */
export function RenameDialog({
  siteId,
  source,
  onDone,
  onClose,
}: {
  siteId: number;
  source: RenameSource;
  onDone: (result: Renamed) => void;
  onClose: () => void;
}) {
  const isFolder = source.collection === 'folders';
  const [name, setName] = useState(source.name);
  const [typedSlug, setTypedSlug] = useState(source.slug ?? '');
  const [fromName, setFromName] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const fields = Object.fromEntries(
    (failure?.fieldErrors ?? []).map((field) => [field.path.split('.')[0]!, field.message]),
  );

  const slug = fromName ? (slugify(name) ?? '') : typedSlug;
  const cleanSlug = slug.trim();
  const moves = Boolean(cleanSlug) && cleanSlug !== (source.slug ?? '');
  const newPath = moves ? renamedPath(source.path, cleanSlug) : null;
  const live = source.status === 'published' || source.status === 'changed';

  const submit = async () => {
    setPending(true);
    setFailure(null);
    const result = await renameItem({
      siteId,
      item: { collection: source.collection, id: source.id },
      name,
      slug,
    }).catch((): Failure => ({
      ok: false,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    if (result.ok) return onDone(result);
    setPending(false);
    setFailure(result);
  };

  const shown = new Set(['name', 'slug', 'path']);
  const unplaced = Object.keys(fields).every((key) => !shown.has(key));

  return (
    <Modal
      title={`Rename ${isFolder ? 'the folder' : ''} ${source.name}`.replace(/\s+/g, ' ')}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Renaming…' : 'Rename'}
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
        help="The last part of the address."
      >
        <input
          className={`${FORM_INPUT} disabled:bg-slate-50 disabled:text-slate-500`}
          value={slug}
          disabled={fromName}
          onChange={(event) => setTypedSlug(event.target.value)}
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm text-fg-muted">
        <input
          type="checkbox"
          className="size-4 accent-brand"
          checked={fromName}
          onChange={(event) => {
            setFromName(event.target.checked);
            if (!event.target.checked) setTypedSlug(slug);
          }}
        />
        Update the slug from the name
      </label>
      {newPath && (
        <div className="space-y-0.5 font-mono text-sm text-fg-muted [overflow-wrap:anywhere]">
          <p>{source.path}</p>
          <p className="flex items-start gap-1.5 font-semibold text-fg">
            <Icon name="arrowRight" width={16} height={16} className="mt-0.5 shrink-0" />
            <span>{newPath}</span>
          </p>
        </div>
      )}
      {moves && (isFolder || live) && (
        <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning-text">
          {isFolder
            ? 'Everything inside this folder moves to the new address. Published pages keep their old address as a redirect.'
            : source.status === 'changed'
              ? 'This page has unpublished changes: the new address is saved in the draft and goes live, with a redirect from the old one, when it is published.'
              : 'The old address will redirect to the new one.'}
        </p>
      )}
      {unplaced && <FormError message={failure?.message ?? null} />}
    </Modal>
  );
}
