'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { FormError, Modal } from '@/studio/components/shell/Modal';
import { assetUsage, deleteAsset, loadMoreAssets, saveAsset } from '@/studio/assets-actions';
import { confirmsDelete, usageSummary, type AssetUser } from '@/studio/lib/assetUsage';
import { editorHref } from '@/studio/lib/content';
import { settingsHref } from '@/studio/lib/settings';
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
  sendUpload,
  uploadProblem,
  uploadRequest,
} from '@/studio/lib/uploads';
import {
  button,
  cx,
  INPUT_BARE,
  INPUT_GROUP,
  PAGE,
  PageHeader,
  DetailsPanel,
  FIELD,
} from '@/studio/components/ui';
import { unreachable } from '@/studio/lib/action-result';
import { useUrlSearch } from '@/studio/hooks/useUrlSearch';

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
  canDelete = false,
}: {
  site: { id: number; slug: string };
  base: string;
  query: AssetQuery;
  initial: AssetRow[];
  total: number;
  /** Site admins and super-admins (Payload's Media delete access says the same). */
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [assets, setAssets] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [selected, setSelected] = useState<AssetRow | null>(null);
  const [uploading, setUploading] = useState<{ file: File | null } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Search: typed text goes to the address after a pause.
  const [search, setSearch] = useUrlSearch(query.q ?? '', (q) => assetsHref(base, { ...query, q }));

  const loadMore = async () => {
    setLoading(true);
    setLoadError(null);
    const result = await loadMoreAssets(site.id, query, assets.length).catch(unreachable);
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
        className={cx(PAGE, 'min-w-0 flex-1 transition-colors', dragging && 'bg-brand-soft')}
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
        <PageHeader
          title="Assets"
          description={
            <>
              {total} {total === 1 ? 'file' : 'files'}
              {query.q || query.type ? ' found' : ''}. Drop a file here to upload it.
            </>
          }
          actions={
            <button
              type="button"
              onClick={() => setUploading({ file: null })}
              className={button({ variant: 'primary' })}
            >
              <Icon name="upload" width={16} height={16} /> Upload
            </button>
          }
        />

        {notice && (
          <p role="status" className="mb-3 text-sm text-brand-text">
            {notice}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className={cx(INPUT_GROUP, 'min-w-56 flex-1 basis-64')}>
            <Icon name="search" width={16} height={16} className="shrink-0 text-fg-subtle" />
            <input
              type="search"
              aria-label="Search files"
              placeholder="Search by file name, alt text or title…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={INPUT_BARE}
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
            className="rounded-md border border-line-strong bg-surface px-3 py-2 text-sm"
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {assets.length === 0 ? (
          <p className="mt-16 text-center text-sm text-fg-subtle">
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
                  className={`block w-full overflow-hidden rounded-lg border bg-surface text-left hover:border-teal-600 ${
                    selected?.id === asset.id
                      ? 'border-teal-600 ring-2 ring-teal-600/30'
                      : 'border-line'
                  }`}
                >
                  <Preview asset={asset} className="h-32" />
                  <span className="block truncate px-2 pt-2 text-sm text-fg">{asset.filename}</span>
                  <span
                    className={`block truncate px-2 pb-2 text-xs ${asset.alt ? 'text-fg-subtle' : 'text-warning-text'}`}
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
              className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-60"
            >
              {loading
                ? 'Loading…'
                : `Load ${Math.min(ASSETS_PAGE_SIZE, total - assets.length)} more`}
            </button>
            {loadError && <p className="mt-2 text-sm text-danger-text">{loadError}</p>}
          </div>
        )}
      </main>

      {selected && (
        <Details
          key={selected.id}
          site={site}
          asset={selected}
          canDelete={canDelete}
          onSaved={replace}
          onDeleted={(asset) => {
            setAssets((current) => current.filter((item) => item.id !== asset.id));
            setTotal((count) => Math.max(0, count - 1));
            setSelected(null);
            setNotice(`Deleted ${asset.filename}.`);
          }}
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
      className={`flex w-full items-center justify-center bg-slate-100 text-sm font-semibold text-fg-subtle ${className}`}
    >
      {asset.mimeType === 'application/pdf' ? 'PDF' : 'File'}
    </span>
  );
}

/** A file's details; its alt text and title can be changed. */
function Details({
  site,
  asset,
  canDelete,
  onSaved,
  onDeleted,
  onClose,
}: {
  site: { id: number; slug: string };
  asset: AssetRow;
  canDelete: boolean;
  onSaved: (asset: AssetRow) => void;
  onDeleted: (asset: AssetRow) => void;
  onClose: () => void;
}) {
  const [usage, setUsage] = useState<
    { state: 'loading' } | { state: 'ok'; users: AssetUser[] } | { state: 'error'; message: string }
  >({ state: 'loading' });
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    let current = true;
    void assetUsage(site.id, asset.id)
      .catch(unreachable)
      .then((result) => {
        if (!current) return;
        setUsage(
          result.ok
            ? { state: 'ok', users: result.users }
            : { state: 'error', message: result.message },
        );
      });
    return () => {
      current = false;
    };
  }, [site.id, asset.id]);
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
    const result = await saveAsset(asset.id, { alt, title }).catch(unreachable);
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
    <DetailsPanel label="File details" title={asset.filename} onClose={onClose}>
      <Preview asset={asset} className="h-56 rounded-md" />
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-fg-subtle">{label}</dt>
            <dd className="text-fg">{value}</dd>
          </div>
        ))}
      </dl>
      {address && (
        <div className="flex items-center gap-2">
          <input
            readOnly
            aria-label="File address"
            value={address}
            className="min-w-0 flex-1 rounded border border-line bg-sunken px-2 py-1 text-xs text-fg-muted"
          />
          <button
            type="button"
            onClick={() => void navigator.clipboard?.writeText(address).then(() => setCopied(true))}
            className={button({ variant: 'secondary', size: 'xs' })}
          >
            <Icon name={copied ? 'check' : 'copy'} width={14} height={14} />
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
          <span className="mb-1 block text-xs font-semibold text-fg-muted">
            Alt text <span className="text-danger-text">*</span>
          </span>
          <input
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            placeholder='What it shows, e.g. "GEICO logo"'
            className={FIELD}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Optional tooltip text"
            className={FIELD}
          />
        </label>
        <FormError message={state.error} />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={state.busy || !changed}
            className={button({ variant: 'primary' })}
          >
            {state.busy ? 'Saving…' : 'Save'}
          </button>
          {state.saved && !changed && (
            <span role="status" className="text-sm text-brand-text">
              Saved
            </span>
          )}
        </div>
      </form>
      <section aria-label="Where it is used" className="space-y-2 border-t border-line pt-3">
        <h3 className="text-xs font-semibold text-fg-muted">Where it is used</h3>
        {usage.state === 'loading' ? (
          <p className="text-sm text-fg-subtle">Checking where it is used…</p>
        ) : usage.state === 'error' ? (
          <p className="text-sm text-danger-text">{usage.message}</p>
        ) : (
          <>
            <p className="text-sm text-fg-muted">{usageSummary(usage.users)}</p>
            <UsageList site={site} users={usage.users} />
          </>
        )}
      </section>
      {canDelete && (
        <div className="border-t border-line pt-3">
          <button
            type="button"
            disabled={usage.state === 'loading'}
            onClick={() => setDeleting(true)}
            className={button({ variant: 'danger-ghost', size: 'xs' })}
          >
            <Icon name="trash" width={14} height={14} /> Delete file…
          </button>
        </div>
      )}
      <p className="border-t border-line pt-3 text-xs text-fg-subtle">
        To replace the file or set its focal point, open it in{' '}
        <a
          href={`/admin/collections/media/${asset.id}`}
          className="font-semibold text-brand-text underline"
        >
          Payload’s form
        </a>
        .
      </p>
      {deleting && usage.state !== 'loading' && (
        <DeleteDialog
          site={site}
          asset={asset}
          users={usage.state === 'ok' ? usage.users : null}
          onClose={() => setDeleting(false)}
          onDeleted={() => onDeleted(asset)}
        />
      )}
    </DetailsPanel>
  );
}

const KIND_LABELS: Record<AssetUser['kind'], string> = {
  page: 'Page',
  author: 'Author',
  settings: 'Settings',
  saved: 'Saved section',
};

function userHref(site: { slug: string }, user: AssetUser): string {
  if (user.kind === 'page') return editorHref(site.slug, user.id, user.path);
  if (user.kind === 'author') return editorHref(site.slug, user.id, user.path, 'authors');
  if (user.kind === 'settings') return settingsHref(site.slug, 'site');
  return `/admin/studio/sites/${site.slug}/blocks?tab=saved`;
}

/** The places a file is used, each opening where it can be changed. */
function UsageList({ site, users }: { site: { slug: string }; users: AssetUser[] }) {
  if (users.length === 0) return null;
  return (
    <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
      {users.map((user) => (
        <li key={`${user.kind}:${user.id}`} className="flex items-baseline gap-2">
          <a
            href={userHref(site, user)}
            className="min-w-0 flex-1 truncate text-brand-text hover:underline"
            title={user.path ?? undefined}
          >
            {user.name}
          </a>
          <span className="shrink-0 text-xs text-fg-subtle">
            {KIND_LABELS[user.kind]}
            {user.live ? ' · live' : ''}
            {user.draft && !user.live ? ' · draft' : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Confirms a delete. A file in use needs its name typed; the server checks the places again and
 * answers with them when the file came into use meanwhile.
 */
function DeleteDialog({
  site,
  asset,
  users: initialUsers,
  onClose,
  onDeleted,
}: {
  site: { id: number; slug: string };
  asset: AssetRow;
  /** Null when where it is used could not be found out: treated as in use. */
  users: AssetUser[] | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });
  const inUse = users === null || users.length > 0;
  const ready = !inUse || confirmsDelete(asset.filename, typed);

  const remove = async () => {
    if (!ready) return;
    setState({ busy: true, error: null });
    const result = await deleteAsset(site.id, asset.id, inUse ? typed : null).catch(unreachable);
    if (result.ok) return onDeleted();
    if ('users' in result && result.users) setUsers(result.users);
    setState({ busy: false, error: result.message });
  };

  return (
    <Modal
      title={`Delete ${asset.filename}?`}
      onClose={onClose}
      onSubmit={() => void remove()}
      size={inUse ? 'lg' : 'md'}
      actions={
        <button
          type="submit"
          disabled={state.busy || !ready}
          className={button({ variant: 'danger' })}
        >
          {state.busy ? 'Deleting…' : 'Delete file'}
        </button>
      }
    >
      {inUse ? (
        <>
          <p className="text-sm text-fg">
            {users === null
              ? 'Where this file is used could not be checked. '
              : `${usageSummary(users)} `}
            Deleting it removes it from {users === null ? 'any place' : 'every place'} that uses it,
            live pages included. Images and files there will be empty until someone picks another.
            This cannot be undone.
          </p>
          {users && <UsageList site={site} users={users} />}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">
              Type <span className="font-mono">{asset.filename}</span> to confirm
            </span>
            <input
              autoFocus
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className={FIELD}
            />
          </label>
        </>
      ) : (
        <p className="text-sm text-fg">
          It is not used on any page, author, setting or saved section. This cannot be undone.
        </p>
      )}
      <FormError message={state.error} />
    </Modal>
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
    const result = await sendUpload(MEDIA_UPLOAD_URL, uploadRequest(file!, alt, siteId));
    if (result.ok) return onUploaded(assetRowOf(result.doc));
    setState({ busy: false, error: result.message });
  };

  return (
    <Modal
      title="Upload a file"
      onClose={onClose}
      onSubmit={() => void upload()}
      actions={
        <button type="submit" disabled={state.busy} className={button({ variant: 'primary' })}>
          {state.busy ? 'Uploading…' : 'Upload'}
        </button>
      }
    >
      <div>
        <label htmlFor={fileId} className="mb-1 block text-xs font-semibold text-fg-muted">
          File
        </label>
        {dropped && file === dropped ? (
          <p className="text-sm text-fg-muted">
            {file.name} <span className="text-fg-subtle">({formatBytes(file.size)})</span>
          </p>
        ) : null}
        <input
          id={fileId}
          type="file"
          accept={UPLOAD_ACCEPT}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-sm"
        />
        <p className="mt-1 text-xs text-fg-subtle">
          PNG, JPEG, WebP, GIF, AVIF or PDF, up to 10 MB.
        </p>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">
          {isDocument(file?.type) ? 'File description' : 'Alt text'}{' '}
          <span className="text-danger-text">*</span>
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
          className={FIELD}
        />
      </label>
      <FormError message={state.error} />
    </Modal>
  );
}
