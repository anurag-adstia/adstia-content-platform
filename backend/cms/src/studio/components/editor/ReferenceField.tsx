'use client';

import type { StudioCollection } from '@adstia/sdk';
import { useEffect, useId, useRef, useState } from 'react';

import { searchDocuments, type DocumentOption } from '@/studio/actions';
import { infoOf, referenceKey, referenceOf, type ReferenceInfo } from '@/studio/lib/references';
import {
  acceptFor,
  isDocument,
  MEDIA_UPLOAD_URL,
  PDF_ACCEPT,
  SIGNED_OUT_MESSAGE,
  sendUpload,
  uploadProblem,
  uploadRequest,
} from '@/studio/lib/uploads';

import type { InputProps } from './fields';
import { usePanel } from './panel';
import { button } from '@/studio/components/ui';
import { Icon } from '@/studio/components/shell/icons';

type Stored = string | number | { relationTo: string; value: string | number };

/**
 * Relationship and upload fields: what they point to (names, media thumbnails), and a search
 * picker that lists only documents the field accepts: of the page's site, matching the field's
 * filter, readable by the editor.
 */
export function ReferenceField(props: InputProps) {
  const { field, path, value } = props;
  const { schema, references, setValue } = usePanel();
  const [open, setOpen] = useState(false);
  const collections = [field.relationTo ?? []].flat();
  const polymorphic = Array.isArray(field.relationTo);
  const items = (field.hasMany ? (Array.isArray(value) ? value : []) : value == null ? [] : [value])
    .map((item) => ({ stored: item as Stored, ref: referenceOf(field, item) }))
    .filter((item) => item.ref !== null);

  const remove = (index: number) => {
    if (!field.hasMany) return setValue(path, null);
    setValue(
      path,
      items.filter((_, other) => other !== index).map((item) => item.stored),
    );
  };

  const choose = (collection: string, option: DocumentOption) => {
    const stored: Stored = polymorphic ? { relationTo: collection, value: option.id } : option.id;
    if (field.hasMany) {
      const exists = items.some(
        (item) => item.ref!.collection === collection && String(item.ref!.id) === String(option.id),
      );
      if (!exists) setValue(path, [...items.map((item) => item.stored), stored]);
    } else {
      setValue(path, stored);
    }
    setOpen(false);
  };

  return (
    <div id={props.id} aria-describedby={props.describedBy || undefined}>
      {items.length > 0 && (
        <ul className="mb-2 space-y-1">
          {items.map((item, index) => {
            const ref = item.ref!;
            const info = references[referenceKey(ref.collection, ref.id)];
            const collection = schema.collections[ref.collection];
            return (
              <li
                key={`${ref.collection}:${ref.id}`}
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-surface px-2 py-1.5"
              >
                <Thumbnail info={info} />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm ${info ? 'text-slate-800' : 'text-slate-400'}`}
                  >
                    {info?.label ?? `${collection?.labels.singular ?? ref.collection} #${ref.id}`}
                  </span>
                  {(polymorphic || info?.detail) && (
                    <span className="block truncate text-xs text-slate-500">
                      {[
                        polymorphic && (collection?.labels.singular ?? ref.collection),
                        info?.detail,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </span>
                {!field.readOnly && (
                  <button
                    type="button"
                    aria-label={`Remove ${info?.label ?? `#${ref.id}`}`}
                    onClick={() => remove(index)}
                    className={button({ variant: 'ghost', size: 'xs', icon: true })}
                  >
                    <Icon name="close" width={16} height={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!field.readOnly &&
        (open ? (
          <DocumentPicker
            collections={collections}
            filter={field.filterOptions}
            onChoose={choose}
            onClose={() => setOpen(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:border-teal-600 hover:text-teal-800"
          >
            <Icon
              name={field.hasMany || items.length === 0 ? 'plus' : 'refresh'}
              width={16}
              height={16}
            />
            {field.hasMany || items.length === 0 ? 'Choose' : 'Replace'}
          </button>
        ))}
    </div>
  );
}

export function Thumbnail({ info }: { info: ReferenceInfo | undefined }) {
  if (isDocument(info?.mimeType ?? undefined)) {
    return (
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded bg-red-50 text-2xs font-bold text-red-700"
      >
        PDF
      </span>
    );
  }
  if (!info?.url || !info.mimeType?.startsWith('image/')) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a CMS file, shown as it is
    <img src={info.url} alt="" className="size-10 shrink-0 rounded bg-slate-100 object-contain" />
  );
}

/**
 * Search documents of the given collections (of the page's site, matching `filter`, readable by
 * the editor) and choose one. For a file collection (media), a new file can be uploaded and is
 * chosen at once.
 */
export function DocumentPicker({
  collections,
  filter,
  onChoose,
  onClose,
}: {
  collections: string[];
  filter?: Record<string, unknown>;
  onChoose: (collection: string, option: DocumentOption) => void;
  onClose: () => void;
}) {
  const { schema, siteId, addReferences } = usePanel();
  const [collection, setCollection] = useState(collections[0] ?? '');
  const [search, setSearch] = useState('');
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'ready'; options: DocumentOption[] }
    | { status: 'failed'; signedOut: boolean }
  >({ status: 'loading' });
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    const timer = setTimeout(
      async () => {
        const result = await searchDocuments({ collection, search, siteId, filter }).catch(
          () => ({ ok: false, reason: 'failed' }) as const,
        );
        // An older search finishing late must not replace a newer one.
        if (id !== request.current) return;
        setState(
          result.ok
            ? { status: 'ready', options: result.options }
            : { status: 'failed', signedOut: result.reason === 'signed-out' },
        );
      },
      search ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [collection, search, siteId, filter]);

  const meta = schema.collections[collection];
  const [uploading, setUploading] = useState(false);
  return (
    <div
      className="rounded-md border border-teal-600 bg-surface p-2 shadow-sm"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          // Close the picker only; the editor must not also go up a level.
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
    >
      {collections.length > 1 && (
        <div role="tablist" className="mb-2 flex gap-1">
          {collections.map((slug) => (
            <button
              key={slug}
              type="button"
              role="tab"
              aria-selected={slug === collection}
              onClick={() => {
                setState({ status: 'loading' });
                setCollection(slug);
              }}
              className={`rounded px-2 py-1 text-xs font-medium ${
                slug === collection
                  ? 'bg-strong text-on-strong'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {schema.collections[slug]?.labels.plural ?? slug}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          autoFocus
          type="search"
          aria-label={`Search ${meta?.labels.plural ?? collection}`}
          placeholder={`Search ${(meta?.labels.plural ?? collection).toLowerCase()}…`}
          value={search}
          onChange={(event) => {
            setState({ status: 'loading' });
            setSearch(event.target.value);
          }}
          className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-teal-600"
        />
        {meta?.upload && siteId !== null && (
          <button
            type="button"
            aria-expanded={uploading}
            onClick={() => setUploading((current) => !current)}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2 text-sm font-medium text-teal-800 hover:bg-teal-50"
          >
            <Icon name="upload" width={14} height={14} />
            Upload
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 text-sm text-slate-500 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
      {uploading && siteId !== null && meta?.upload && (
        <UploadForm
          media={meta}
          accept={acceptFor(filter)}
          siteId={siteId}
          onUploaded={(option) => {
            const { id, ...info } = option;
            addReferences({ [referenceKey(collection, id)]: info });
            onChoose(collection, option);
          }}
        />
      )}
      <div className="mt-2 max-h-72 overflow-y-auto" aria-live="polite">
        {state.status === 'loading' && <p className="p-2 text-sm text-slate-400">Searching…</p>}
        {state.status === 'failed' && (
          <p className="p-2 text-sm text-red-600">
            {state.signedOut ? SIGNED_OUT_MESSAGE : 'The search failed. Try again.'}
          </p>
        )}
        {state.status === 'ready' && state.options.length === 0 && (
          <p className="p-2 text-sm text-slate-500">Nothing found.</p>
        )}
        {state.status === 'ready' && (
          <ul>
            {state.options.map((option) => (
              <li key={String(option.id)}>
                <button
                  type="button"
                  onClick={() => {
                    const { id, ...info } = option;
                    addReferences({ [referenceKey(collection, id)]: info });
                    onChoose(collection, option);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-teal-50"
                >
                  <Thumbnail info={option} />
                  <span className="min-w-0">
                    <span className="block truncate">{option.label}</span>
                    {option.detail && (
                      <span className="block truncate text-xs text-slate-500">{option.detail}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** A new file for the media library: the file, its alt text, then Upload (milestone 5). */
function UploadForm({
  media,
  accept,
  siteId,
  onUploaded,
}: {
  media: StudioCollection;
  /** The file types this field takes (PDFs only, for the File block). */
  accept: string;
  siteId: number;
  onUploaded: (option: DocumentOption) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });
  const altId = useId();
  const describesFile = accept === PDF_ACCEPT || isDocument(file?.type);

  const upload = async () => {
    const problem = uploadProblem(file, alt, accept);
    if (problem) return setState({ busy: false, error: problem });
    setState({ busy: true, error: null });
    const result = await sendUpload(MEDIA_UPLOAD_URL, uploadRequest(file!, alt, siteId));
    if (result.ok) {
      return onUploaded({ id: result.doc.id as number, ...infoOf(media, result.doc) });
    }
    setState({ busy: false, error: result.message });
  };

  return (
    <div className="mt-2 space-y-2 rounded-md bg-slate-50 p-2">
      <input
        type="file"
        aria-label="File to upload"
        accept={accept}
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        className="block w-full text-sm file:mr-2 file:rounded file:border-0 file:bg-surface file:px-2 file:py-1 file:text-sm"
      />
      <label htmlFor={altId} className="block text-xs font-semibold text-slate-700">
        {describesFile ? 'File description' : 'Alt text'} <span className="text-red-600">*</span>
      </label>
      <input
        id={altId}
        value={alt}
        onChange={(event) => setAlt(event.target.value)}
        placeholder={
          describesFile
            ? 'What it is, e.g. "2025 Medicare plan guide"'
            : 'What it shows, e.g. "GEICO logo"'
        }
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-teal-600"
      />
      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="button"
        disabled={state.busy}
        onClick={() => void upload()}
        className="rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
      >
        {state.busy ? 'Uploading…' : 'Upload and choose'}
      </button>
    </div>
  );
}
