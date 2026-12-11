'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { FORM_INPUT, PRIMARY_BUTTON, FormError, Modal } from '@/studio/components/shell/Modal';
import { loadMoreAssets, saveAsset } from '@/studio/assets-actions';
import { utcDateTime } from '@/studio/lib/activity';
import {
  ASSETS_PAGE_SIZE,
  assetRowOf,
  assetsHref,
  formatBytes,
  isImage,
  type AssetQuery,
  type AssetRow,
  type AssetType,
} from '@/studio/lib/assets';
import {
  MEDIA_UPLOAD_URL,
  isDocument,
  UPLOAD_ACCEPT,
  uploadOutcome,
  uploadProblem,
  uploadRequest,
} from '@/studio/lib/uploads';

const TYPE_LABELS: Record<'' | AssetType, string> = {
  '': 'All files',
  image: 'Images',
  pdf: 'PDFs',
};

/**
 * Assets (studio-admin.md §14): the site's media library. Search and the type filter live in the
 * address; a file is uploaded with its alt text (button, or dropped on the page); clicking a file
 * shows its details, where its alt text and title can be changed.
 */
export function AssetsView({
  site,
  base,
  query,
  initial,
  total: initialTotal,
}: {
  site: { id: number; slug: string };
  base: string;
  query: AssetQuery;
  initial: AssetRow[];
  total: number;
}) {
  const router = useRouter();
  const [assets, setAssets] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [selected, setSelected] = useState<AssetRow | null>(null);
  const [uploading, setUploading] = useState<{ file: File | null } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Search: typed text goes to the address after a pause.
  const [search, setSearch] = useState(query.q ?? '');
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) return;
    const timer = setTimeout(() => router.replace(assetsHref(base, { ...query, q: search })), 300);
    return () => clearTimeout(timer);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps -- only typing starts a search

  const loadMore = async () => {
    setLoading(true);
    setLoadError(null);
    const result = await loadMoreAssets(site.id, query, assets.length).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
    }));
    setLoading(false);
    if (result.ok) setAssets((current) => [...current, ...result.assets]);
    else setLoadError(result.message);
  };

  const replace = (asset: AssetRow) => {
    setAssets((current) => current.map((item) => (item.id === asset.id ? asset : item)));
    setSelected(asset);
  };

  return (
    <div className="flex min-h-screen">
      <main
        className={`mx-auto max-w-7xl flex-1 px-10 py-12 ${dragging ? 'bg-teal-50/60' : ''}`}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) setUploading({ file });
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#1b2440]">Assets</h1>
            <p className="mt-1 text-sm text-slate-500">
              {total} {total === 1 ? 'file' : 'files'}
              {query.q || query.type ? ' found' : ''}. Drop a file here to upload it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUploading({ file: null })}
            className="flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Icon name="plus" width={16} height={16} /> Upload
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <label className="flex min-w-64 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 focus-within:border-teal-600">
            <Icon name="search" width={18} height={18} className="text-slate-400" />
            <input
              type="search"
              aria-label="Search files"
              placeholder="Search by file name, alt text or title…"
              value={search}
              onChange={(event) => {
                typed.current = true;
                setSearch(event.target.value);
              }}
              className="w-full py-2 text-sm outline-none"
            />
          </label>
          <select
            aria-label="File type"
            value={query.type ?? ''}
            onChange={(event) =>
              router.replace(
                assetsHref(base, { ...query, type: (event.target.value || null) as AssetType }),
              )
            }
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {assets.length === 0 ? (
          <p className="mt-16 text-center text-sm text-slate-500">
            {query.q || query.type ? 'No files match.' : 'No files yet. Upload the first one.'}
          </p>
        ) : (
          <ul
            aria-label="Files"
            className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4"
          >
            {assets.map((asset) => (
              <li key={asset.id}>
                <button
                  type="button"
                  aria-pressed={selected?.id === asset.id}
                  onClick={() => setSelected(asset)}
                  className={`block w-full overflow-hidden rounded-lg border bg-white text-left hover:border-teal-600 ${
                    selected?.id === asset.id
                      ? 'border-teal-600 ring-2 ring-teal-600/30'
                      : 'border-slate-200'
                  }`}
                >
                  <Preview asset={asset} className="h-32" />
                  <span className="block truncate px-2 pt-2 text-sm text-slate-800">
                    {asset.filename}
                  </span>
                  <span
                    className={`block truncate px-2 pb-2 text-xs ${asset.alt ? 'text-slate-500' : 'text-amber-700'}`}
                  >
                    {asset.alt ?? 'No alt text'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {assets.length < total && (
          <div className="mt-6 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadMore()}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-60"
            >
              {loading
                ? 'Loading…'
                : `Load ${Math.min(ASSETS_PAGE_SIZE, total - assets.length)} more`}
            </button>
            {loadError && <p className="mt-2 text-sm text-red-700">{loadError}</p>}
          </div>
        )}
      </main>

      {selected && (
        <Details
          key={selected.id}
          asset={selected}
          onSaved={replace}
          onClose={() => setSelected(null)}
        />
      )}
      {uploading && (
        <UploadDialog
          siteId={site.id}
          file={uploading.file}
          onClose={() => setUploading(null)}
          onUploaded={(asset) => {
            setUploading(null);
            setAssets((current) => [asset, ...current]);
            setTotal((count) => count + 1);
            setSelected(asset);
          }}
        />
      )}
    </div>
  );
}

function Preview({ asset, className }: { asset: AssetRow; className: string }) {
  return isImage(asset) && asset.url ? (
    // eslint-disable-next-line @next/next/no-img-element -- media of any size, from the CMS
    <img
      src={asset.url}
      alt=""
      loading="lazy"
      className={`w-full bg-slate-100 object-contain ${className}`}
    />
  ) : (
    <span
      className={`flex w-full items-center justify-center bg-slate-100 text-sm font-semibold text-slate-500 ${className}`}
    >
      {asset.mimeType === 'application/pdf' ? 'PDF' : 'File'}
    </span>
  );
}

/** A file's details; its alt text and title can be changed. */
function Details({
  asset,
  onSaved,
  onClose,
}: {
  asset: AssetRow;
  onSaved: (asset: AssetRow) => void;
  onClose: () => void;
}) {
  const [alt, setAlt] = useState(asset.alt ?? '');
  const [title, setTitle] = useState(asset.title ?? '');
  const [state, setState] = useState<{ busy: boolean; error: string | null; saved: boolean }>({
    busy: false,
    error: null,
    saved: false,
  });
  const [copied, setCopied] = useState(false);
  const address = asset.url ? new URL(asset.url, window.location.origin).href : null;
  const changed = alt !== (asset.alt ?? '') || title !== (asset.title ?? '');

  const save = async () => {
    setState({ busy: true, error: null, saved: false });
    const result = await saveAsset(asset.id, { alt, title }).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
    }));
    if (!result.ok) return setState({ busy: false, error: result.message, saved: false });
    setState({ busy: false, error: null, saved: true });
    onSaved(result.asset);
  };

  const facts: [string, string][] = [
    ['Type', asset.mimeType ?? '—'],
    ['Size', formatBytes(asset.filesize)],
    ...(asset.width && asset.height
      ? ([['Dimensions', `${asset.width} × ${asset.height}`]] as [string, string][])
      : []),
    ['Uploaded', asset.createdAt ? utcDateTime(asset.createdAt) : '—'],
  ];

  return (
    <aside
      aria-label="File details"
      className="sticky top-0 flex h-screen w-96 shrink-0 flex-col border-l border-slate-200 bg-white"
    >
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{asset.filename}</h2>
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="rounded px-2 text-lg text-slate-500 hover:bg-slate-100"
        >
          ×
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <Preview asset={asset} className="h-56 rounded-md" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
        {address && (
          <div className="flex items-center gap-2">
            <input
              readOnly
              aria-label="File address"
              value={address}
              className="min-w-0 flex-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600"
            />
            <button
              type="button"
              onClick={() =>
                void navigator.clipboard?.writeText(address).then(() => setCopied(true))
              }
              className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="space-y-3"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">
              Alt text <span className="text-red-600">*</span>
            </span>
            <input
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
              placeholder='What it shows, e.g. "GEICO logo"'
              className={FORM_INPUT}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Optional tooltip text"
              className={FORM_INPUT}
            />
          </label>
          <FormError message={state.error} />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={state.busy || !changed} className={PRIMARY_BUTTON}>
              {state.busy ? 'Saving…' : 'Save'}
            </button>
            {state.saved && !changed && (
              <span role="status" className="text-sm text-teal-700">
                Saved
              </span>
            )}
          </div>
        </form>
        <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
          To replace the file, set its focal point or delete it, open it in{' '}
          <a
            href={`/admin/collections/media/${asset.id}`}
            className="font-semibold text-teal-800 underline"
          >
            Payload’s form
          </a>
          . Deleting a file removes it from every page that uses it.
        </p>
      </div>
    </aside>
  );
}

/** A new file: the file (chosen, or dropped on the page) and its alt text. */
function UploadDialog({
  siteId,
  file: dropped,
  onClose,
  onUploaded,
}: {
  siteId: number;
  file: File | null;
  onClose: () => void;
  onUploaded: (asset: AssetRow) => void;
}) {
  const [file, setFile] = useState<File | null>(dropped);
  const [alt, setAlt] = useState('');
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });
  const fileId = useId();

  const upload = async () => {
    const problem = uploadProblem(file, alt);
    if (problem) return setState({ busy: false, error: problem });
    setState({ busy: true, error: null });
    const result = await fetch(MEDIA_UPLOAD_URL, uploadRequest(file!, alt, siteId))
      .then(async (response) =>
        uploadOutcome(response.status, await response.json().catch(() => null)),
      )
      .catch(() => uploadOutcome(0, null));
    if (result.ok) return onUploaded(assetRowOf(result.doc));
    setState({ busy: false, error: result.message });
  };

  return (
    <Modal
      title="Upload a file"
      onClose={onClose}
      onSubmit={() => void upload()}
      actions={
        <button type="submit" disabled={state.busy} className={PRIMARY_BUTTON}>
          {state.busy ? 'Uploading…' : 'Upload'}
        </button>
      }
    >
      <div>
        <label htmlFor={fileId} className="mb-1 block text-xs font-semibold text-slate-700">
          File
        </label>
        {dropped && file === dropped ? (
          <p className="text-sm text-slate-700">
            {file.name} <span className="text-slate-500">({formatBytes(file.size)})</span>
          </p>
        ) : null}
        <input
          id={fileId}
          type="file"
          accept={UPLOAD_ACCEPT}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-sm"
        />
        <p className="mt-1 text-xs text-slate-500">
          PNG, JPEG, WebP, GIF, AVIF or PDF, up to 10 MB.
        </p>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-slate-700">
          {isDocument(file?.type) ? 'File description' : 'Alt text'}{' '}
          <span className="text-red-600">*</span>
        </span>
        <input
          autoFocus
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          placeholder={
            isDocument(file?.type)
              ? 'What it is, e.g. "2025 Medicare plan guide"'
              : 'What it shows, e.g. "GEICO logo"'
          }
          className={FORM_INPUT}
        />
      </label>
      <FormError message={state.error} />
    </Modal>
  );
}
