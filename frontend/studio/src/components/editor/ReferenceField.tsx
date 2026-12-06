'use client';

import { useEffect, useRef, useState } from 'react';

import { searchDocuments, type DocumentOption } from '@/app/actions';
import { referenceKey, referenceOf, type ReferenceInfo } from '@/lib/references';

import type { InputProps } from './fields';
import { usePanel } from './panel';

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
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1.5"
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
                    className="rounded px-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  >
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!field.readOnly &&
        (open ? (
          <Picker
            collections={collections}
            filter={field.filterOptions}
            onChoose={choose}
            onClose={() => setOpen(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:border-teal-600 hover:text-teal-800"
          >
            {field.hasMany || items.length === 0 ? '+ Choose' : 'Replace'}
          </button>
        ))}
    </div>
  );
}

function Thumbnail({ info }: { info: ReferenceInfo | undefined }) {
  if (!info?.url || !info.mimeType?.startsWith('image/')) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a CMS file, shown as it is
    <img src={info.url} alt="" className="size-10 shrink-0 rounded bg-slate-100 object-contain" />
  );
}

function Picker({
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
    { status: 'loading' } | { status: 'ready'; options: DocumentOption[] } | { status: 'failed' }
  >({ status: 'loading' });
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    const timer = setTimeout(
      async () => {
        const result = await searchDocuments({ collection, search, siteId, filter }).catch(
          () => ({ ok: false }) as const,
        );
        // An older search finishing late must not replace a newer one.
        if (id !== request.current) return;
        setState(result.ok ? { status: 'ready', options: result.options } : { status: 'failed' });
      },
      search ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [collection, search, siteId, filter]);

  const meta = schema.collections[collection];
  return (
    <div
      className="rounded-md border border-teal-600 bg-white p-2 shadow-sm"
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
                  ? 'bg-slate-900 text-white'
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
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 text-sm text-slate-500 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
      <div className="mt-2 max-h-72 overflow-y-auto" aria-live="polite">
        {state.status === 'loading' && <p className="p-2 text-sm text-slate-400">Searching…</p>}
        {state.status === 'failed' && (
          <p className="p-2 text-sm text-red-600">The search failed. Try again.</p>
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
