'use client';

import type {
  ContentAction,
  ContentFilters,
  ContentItem,
  ContentList,
  ContentParams,
  ContentStatus,
  PageRow,
} from '@adstia/sdk';
import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { toggleFavorite } from '@/studio/actions';
import { loadMorePages, runContentAction } from '@/studio/content-actions';
import { Avatar, Icon, initialsOf } from '@/studio/components/shell/icons';
import {
  AUTHORS_FOLDER_PATH,
  contentHref,
  editorHref,
  filterCount,
  listKeyOf,
  SORT_LABELS,
  STATUS_LABELS,
  summarize,
  type ActionSummary,
  type ContentView as View,
  type PageStarter,
} from '@/studio/lib/content';
import { formatBytes } from '@/lib/contentSize';
import { timeAgo } from '@/studio/lib/sites';

import { BulkDialog } from './BulkDialog';
import { DuplicateDialog, type Duplicated, type DuplicateSource } from './DuplicateDialog';
import { RenameDialog, type Renamed, type RenameSource } from './RenameDialog';
import { AiPageDialog, type AiTopics } from './AiPageDialog';
import { CreateAuthorDialog, CreateFolderDialog, CreatePageDialog } from './CreateDialogs';
import type { FolderOption } from './FolderSelect';

const SELECT =
  'rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none focus:border-teal-600';
const keyOf = (item: ContentItem) => `${item.collection}:${item.id}`;

/** The content list of a site (studio-admin.md §5, §12). */
export function ContentView({
  site,
  list,
  view,
  folderPath,
  params,
  filters,
  templates,
  newPage,
  folders,
  favorites: initialFavorites,
  canDelete,
  now,
  ai = false,
  aiTopics,
}: {
  site: { id: number; slug: string; name: string };
  list: ContentList;
  view: View;
  folderPath: string | null;
  params: ContentParams;
  filters: ContentFilters;
  templates: { value: string; label: string }[];
  /** New page's content types (Home left out once the site has one) and its first choice. */
  newPage: {
    templates: { value: string; label: string }[];
    initial: string;
    /** Pages marked "Use as a template" (studio-admin.md §17). */
    starters?: PageStarter[];
    /** The content types AI can write (article page types). */
    aiTemplates?: { value: string; label: string }[];
    /** Per content type, the page New page starts from unless another is picked. */
    defaultStarters?: Record<string, number>;
  };
  folders: FolderOption[];
  favorites: number[];
  canDelete: boolean;
  now: number;
  /** STUDIO_AI is on: New page offers "Start with AI" (studio-ai.md §4). */
  ai?: boolean;
  /** New page with AI: the site's AI topics. */
  aiTopics?: AiTopics;
}) {
  const router = useRouter();
  // The editor's Close returns here, with this view's search, filter and sort (§3.2).
  useEffect(() => {
    window.sessionStorage.setItem(
      listKeyOf(site.slug),
      window.location.pathname + window.location.search,
    );
  });
  const go = (next: Partial<View>) =>
    router.push(contentHref(site.slug, folderPath, { ...view, ...next }));

  // The pages shown: the server's first 50, plus any loaded since. A new list (another view,
  // or a refresh after an action) starts again from the server's.
  const [shown, setShown] = useState({ list, pages: list.pages });
  if (shown.list !== list) setShown({ list, pages: list.pages });
  const pages = shown.pages;

  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [favorites, setFavorites] = useState(() => new Set(initialFavorites));
  const [creating, setCreating] = useState<'page' | 'page-ai' | 'folder' | 'author' | null>(null);
  // What is typed in one New page dialog, carried to the other (blank ⇄ AI).
  const [pageDraft, setPageDraft] = useState<{
    name: string;
    template: string;
    folder: number | null;
  } | null>(null);
  const switchPageDialog = (
    to: 'page' | 'page-ai',
    draft: { name: string; template: string; folder: number | null },
  ) => {
    setPageDraft(draft);
    setCreating(to);
  };
  const closeCreating = () => {
    setPageDraft(null);
    setCreating(null);
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);
  const [filtersOpen, setFiltersOpen] = useState(filterCount(view) > 0);
  const [bulk, setBulk] = useState<ContentAction | null>(null);
  const [duplicating, setDuplicating] = useState<DuplicateSource | null>(null);
  const [renaming, setRenaming] = useState<RenameSource | null>(null);
  const [summary, setSummary] = useState<ActionSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Search: typed text goes to the address after a pause.
  const [search, setSearch] = useState(view.q);
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) return;
    const timer = setTimeout(() => {
      router.replace(contentHref(site.slug, folderPath, { ...view, q: search }));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps -- only typing starts a search

  // The Authors folder (§7): its own Create new, filters and actions.
  const inAuthors = list.folder?.id === 0 && list.folder.path === AUTHORS_FOLDER_PATH;
  const rows: (ContentItem & { name: string })[] = [
    ...list.folders
      .filter((folder) => !folder.virtual)
      .map((folder) => ({ collection: 'folders' as const, id: folder.id, name: folder.name })),
    ...pages.map((page) => ({
      collection: page.collection ?? ('pages' as const),
      id: page.id,
      name: page.name,
    })),
  ];
  const allSelected = rows.length > 0 && rows.every((row) => selected.has(keyOf(row)));
  const headerBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (headerBox.current) headerBox.current.indeterminate = selected.size > 0 && !allSelected;
  }, [selected, allSelected]);

  const toggle = (item: ContentItem) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(keyOf(item))) next.delete(keyOf(item));
      else next.add(keyOf(item));
      return next;
    });

  const star = async (id: number) => {
    const flip = (set: Set<number>) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    };
    setFavorites(flip);
    const result = await toggleFavorite('pages', id).catch(() => ({ ok: false as const }));
    if (!result.ok) setFavorites(flip);
  };

  const loadMore = async () => {
    setLoading(true);
    setLoadError(null);
    const result = await loadMorePages(site.id, params, pages.length).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
    }));
    setLoading(false);
    if (!result.ok) return setLoadError(result.message);
    setShown((current) => ({ ...current, pages: [...current.pages, ...result.pages] }));
  };

  const chosen = rows.filter((row) => selected.has(keyOf(row)));
  const runBulk = async (action: ContentAction, folder: number | null) => {
    const items = chosen.map(({ collection, id }) => ({ collection, id }));
    const result = await runContentAction(site.id, action, items, folder).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
    }));
    setBulk(null);
    if (!result.ok) {
      setSummary({
        done: null,
        details: [{ name: '', ok: false, text: result.message }],
        failed: 1,
      });
      return;
    }
    const names = new Map(rows.map((row) => [keyOf(row), row.name]));
    setSummary(
      summarize(
        action,
        result.results,
        (collection, id) => names.get(`${collection}:${id}`) ?? `#${id}`,
      ),
    );
    // Keep what was not done selected, to try again or look at.
    setSelected(new Set(result.results.filter((entry) => !entry.ok).map(keyOf)));
    router.refresh();
  };

  // Duplicate (§16): one page or one folder at a time; not the home page (one per site), not
  // authors. The copy goes to the folder the original is in, unless another is chosen.
  const folderOfPath = (path: string | null | undefined) => {
    if (!path) return currentFolder?.id ?? null;
    const parent = path.slice(0, path.lastIndexOf('/'));
    return parent ? (folders.find((folder) => folder.path === parent)?.id ?? null) : null;
  };
  const duplicateSource = ((): DuplicateSource | null => {
    if (chosen.length !== 1 || inAuthors) return null;
    const [row] = chosen;
    if (row!.collection === 'folders') {
      const folder = list.folders.find((entry) => entry.id === row!.id && !entry.virtual);
      return folder
        ? {
            collection: 'folders',
            id: folder.id,
            name: folder.name,
            slug: folder.slug,
            folder: folderOfPath(folder.path),
          }
        : null;
    }
    const page = pages.find((entry) => entry.id === row!.id && !entry.collection);
    // The homepage (at /) is not duplicated or moved.
    if (!page || page.path === '/') return null;
    return {
      collection: 'pages',
      id: page.id,
      name: page.name,
      slug: page.slug,
      folder: folderOfPath(page.path),
    };
  })();
  // Rename (§29): one page or one folder; not the home page (always at /), not authors.
  const renameSource = ((): RenameSource | null => {
    const source = duplicateSource;
    if (!source) return null;
    if (source.collection === 'folders') {
      const folder = list.folders.find((entry) => entry.id === source.id);
      return { ...source, path: folder?.path ?? null };
    }
    const page = pages.find((entry) => entry.id === source.id && !entry.collection);
    return { ...source, path: page?.path ?? null, status: page?.status };
  })();
  const renamed = (source: RenameSource, result: Renamed) => {
    setRenaming(null);
    const moved = result.path && result.path !== source.path;
    setSummary({
      done: `${source.name} renamed${moved ? `: its address is now ${result.path}` : ''}.${result.note ? ` ${result.note}` : ''}`,
      details: [],
      failed: 0,
    });
    setSelected(new Set());
    router.refresh();
  };
  const duplicated = (source: DuplicateSource, result: Duplicated) => {
    setDuplicating(null);
    const copied = result.copied;
    setSummary({
      done: copied
        ? `Folder duplicated to ${result.path ?? 'a new folder'}: ${copied.folders} folder${copied.folders === 1 ? '' : 's'} and ${copied.pages} page${copied.pages === 1 ? '' : 's'}, as drafts.`
        : `${source.name} duplicated${result.path ? ` to ${result.path}` : ''}, as a draft.`,
      details: (result.failed ?? []).map((entry) => ({
        name: entry.name,
        ok: false,
        text: entry.message,
      })),
      failed: result.failed?.length ?? 0,
    });
    setSelected(new Set());
    router.refresh();
  };

  const templateLabel = new Map(templates.map((option) => [option.value, option.label]));
  const currentFolder = list.folder;
  const favoriteIds = [...favorites];

  return (
    <main className="mx-auto max-w-7xl px-10 py-12">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-[#1b2440]">{site.name}</h1>
        <div className="relative" ref={menu}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Icon name="plus" width={16} height={16} /> Create new
            <Icon name="chevronDown" width={16} height={16} />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
              onKeyDown={(event) => event.key === 'Escape' && setMenuOpen(false)}
            >
              {(inAuthors ? (['author'] as const) : (['page', 'folder'] as const)).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  role="menuitem"
                  autoFocus={kind !== 'folder'}
                  onClick={() => {
                    setMenuOpen(false);
                    setCreating(kind);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  <Icon name={kind} width={16} height={16} className="text-slate-400" />
                  {kind === 'page' ? 'Page' : kind === 'author' ? 'Author' : 'Folder'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <label className="flex min-w-64 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 focus-within:border-teal-600">
          <Icon name="search" width={18} height={18} className="text-slate-400" />
          <input
            type="search"
            aria-label="Search pages and folders"
            placeholder="Search by name, slug or path…"
            value={search}
            onChange={(event) => {
              typed.current = true;
              setSearch(event.target.value);
            }}
            className="w-full py-2 text-sm outline-none"
          />
        </label>
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="content-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          className={`${SELECT} flex items-center gap-1.5`}
        >
          Filter{filterCount(view) > 0 && ` (${filterCount(view)})`}
          <Icon name="chevronDown" width={16} height={16} />
        </button>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Sort
          <select
            className={SELECT}
            value={view.sort}
            onChange={(event) => go({ sort: event.target.value as View['sort'] })}
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-pressed={view.favorites}
          onClick={() => go({ favorites: !view.favorites })}
          className={`${SELECT} flex items-center gap-1.5 ${view.favorites ? 'border-amber-400 bg-amber-50 text-amber-800' : ''}`}
        >
          <Icon name="star" filled={view.favorites} width={16} height={16} /> Favorites
        </button>
      </div>

      {filtersOpen && (
        <div
          id="content-filters"
          className="mt-2 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          {!inAuthors && (
            <FilterSelect
              label="Content type"
              value={view.template}
              options={templates}
              onChange={(template) => go({ template })}
            />
          )}
          <FilterSelect
            label="Status"
            value={view.status}
            options={Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))}
            onChange={(status) => go({ status: status as ContentStatus | '' })}
          />
          {!inAuthors && (
            <FilterSelect
              label="Author"
              value={view.author ? String(view.author) : ''}
              options={filters.authors.map((entry) => ({
                value: String(entry.id),
                label: entry.name,
              }))}
              onChange={(author) => go({ author: author ? Number(author) : null })}
            />
          )}
          <FilterSelect
            label="Last editor"
            value={view.editor ? String(view.editor) : ''}
            options={filters.editors.map((entry) => ({
              value: String(entry.id),
              label: entry.name,
            }))}
            onChange={(editor) => go({ editor: editor ? Number(editor) : null })}
          />
          {filterCount(view) > 0 && (
            <button
              type="button"
              onClick={() => go({ template: '', status: '', author: null, editor: null })}
              className="px-2 py-2 text-sm font-medium text-teal-800 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Where the list is */}
      <nav aria-label="Folders" className="mt-6 flex flex-wrap items-center gap-1 text-sm">
        {list.siteWide ? (
          <>
            <span className="font-medium text-slate-800">Results in {site.name}</span>
            <span className="text-slate-500">· {list.totalPages + list.folders.length} found</span>
            <Link
              href={contentHref(site.slug, folderPath, { sort: view.sort })}
              className="ml-2 font-medium text-teal-800 hover:underline"
            >
              Clear search and filters
            </Link>
          </>
        ) : (
          <>
            {currentFolder ? (
              <Link
                href={contentHref(site.slug, null, { sort: view.sort })}
                className="text-slate-500 hover:text-teal-800"
              >
                All content
              </Link>
            ) : (
              <span className="font-medium text-slate-800" aria-current="page">
                All content
              </span>
            )}
            {list.crumbs.map((crumb) => (
              <span key={crumb.id} className="flex items-center gap-1">
                <Icon name="chevronRight" width={14} height={14} className="text-slate-400" />
                <Link
                  href={contentHref(site.slug, crumb.path, { sort: view.sort })}
                  className="text-slate-500 hover:text-teal-800"
                >
                  {crumb.name}
                </Link>
              </span>
            ))}
            {currentFolder && (
              <span className="flex items-center gap-1">
                <Icon name="chevronRight" width={14} height={14} className="text-slate-400" />
                <span className="font-medium text-slate-800" aria-current="page">
                  {currentFolder.name}
                </span>
                <Link
                  href={contentHref(site.slug, list.crumbs.at(-1)?.path ?? null, {
                    sort: view.sort,
                  })}
                  className="ml-3 rounded px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-700/30 hover:bg-teal-50"
                >
                  ↑ Up
                </Link>
              </span>
            )}
          </>
        )}
      </nav>

      {summary && (
        <div
          role="status"
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
            summary.failed ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              {summary.done && <p className="font-medium text-slate-800">{summary.done}</p>}
              {summary.details.length > 0 && (
                <ul className="mt-1 space-y-0.5">
                  {summary.details.map((detail, index) => (
                    <li key={index} className={detail.ok ? 'text-slate-700' : 'text-red-800'}>
                      {detail.name && <span className="font-medium">{detail.name}: </span>}
                      {detail.ok ? detail.text : `not done. ${detail.text}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setSummary(null)}
              className="rounded px-1.5 text-slate-500 hover:bg-white/60"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {selected.size > 0 && (
        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-[#1b2440] px-4 py-2.5 text-sm text-white">
          <span className="mr-2 font-medium">{selected.size} selected</span>
          {(
            [
              'publish',
              'unpublish',
              ...(inAuthors ? [] : ['move']),
              ...(canDelete ? ['delete'] : []),
            ] as ContentAction[]
          ).map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => setBulk(action)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize ${
                action === 'delete' ? 'text-red-200 hover:bg-red-500/20' : 'hover:bg-white/10'
              }`}
            >
              {action === 'move' ? 'Move…' : action}
            </button>
          ))}
          {!inAuthors && (
            <button
              type="button"
              disabled={!renameSource}
              title={
                renameSource
                  ? undefined
                  : selected.size > 1
                    ? 'Select one page or folder to rename'
                    : 'The home page is always at /'
              }
              onClick={() => setRenaming(renameSource)}
              className="rounded-md px-3 py-1.5 font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              Rename…
            </button>
          )}
          {!inAuthors && (
            <button
              type="button"
              disabled={!duplicateSource}
              title={
                duplicateSource
                  ? undefined
                  : selected.size > 1
                    ? 'Select one page or folder to duplicate'
                    : 'The home page cannot be duplicated'
              }
              onClick={() => setDuplicating(duplicateSource)}
              className="rounded-md px-3 py-1.5 font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              Duplicate…
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto rounded-md px-3 py-1.5 text-slate-300 hover:bg-white/10"
          >
            Clear selection
          </button>
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
            <tr>
              <th className="w-10 py-3 pl-4">
                <input
                  ref={headerBox}
                  type="checkbox"
                  aria-label="Select all shown"
                  className="size-4 accent-teal-700"
                  checked={allSelected}
                  onChange={() =>
                    setSelected(allSelected ? new Set() : new Set(rows.map((row) => keyOf(row))))
                  }
                />
              </th>
              <th className="w-8 py-3">
                <span className="sr-only">Status</span>
              </th>
              <th className="py-3">Name</th>
              <th className="py-3">Content type</th>
              <th className="py-3 pr-6 text-right">Size</th>
              <th className="py-3">Last update</th>
              <th className="py-3">Last editor</th>
              <th className="w-12 py-3 pr-4">
                <span className="sr-only">Favourite</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.folders.map((folder) => {
              const item = { collection: 'folders' as const, id: folder.id };
              return (
                <tr key={keyOf(item)} className="hover:bg-slate-50">
                  <td className="py-3 pl-4">
                    {!folder.virtual && (
                      <input
                        type="checkbox"
                        aria-label={`Select folder ${folder.name}`}
                        className="size-4 accent-teal-700"
                        checked={selected.has(keyOf(item))}
                        onChange={() => toggle(item)}
                      />
                    )}
                  </td>
                  <td className="py-3">
                    <Icon name="folder" width={18} height={18} className="text-amber-500" />
                  </td>
                  <td className="py-3">
                    <Link
                      href={contentHref(site.slug, folder.path, { sort: view.sort })}
                      className="font-medium text-[#1b2440] hover:text-teal-700"
                    >
                      {folder.name}
                    </Link>
                    <div className="text-xs text-slate-500">{folder.path}</div>
                  </td>
                  <td className="py-3 text-slate-500">
                    {folder.virtual ? 'Authors folder' : 'Folder'}
                  </td>
                  <td className="py-3 pr-6 text-right tabular-nums text-slate-500">
                    {formatBytes(folder.size)}
                  </td>
                  <td className="py-3 text-slate-500">{timeAgo(folder.updatedAt, now)}</td>
                  <td className="py-3">
                    <Editor editor={folder.lastEditor} />
                  </td>
                  <td />
                </tr>
              );
            })}
            {pages.map((page) => {
              const item = { collection: page.collection ?? ('pages' as const), id: page.id };
              return (
                <PageLine
                  key={keyOf(item)}
                  page={page}
                  siteSlug={site.slug}
                  siteWide={list.siteWide}
                  template={
                    page.collection === 'authors'
                      ? 'Author'
                      : (templateLabel.get(page.template) ?? page.template)
                  }
                  selected={selected.has(keyOf(item))}
                  onSelect={() => toggle(item)}
                  favorite={favorites.has(page.id)}
                  onStar={page.collection === 'authors' ? null : () => star(page.id)}
                  now={now}
                />
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="px-6 py-12 text-center text-sm text-slate-500">
            {list.siteWide
              ? view.favorites && favoriteIds.length === 0
                ? 'No favourites yet: star pages to find them here.'
                : 'Nothing matches.'
              : currentFolder
                ? 'This folder is empty.'
                : 'No content yet.'}
          </p>
        )}
      </div>

      {pages.length < list.totalPages && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <span className="text-slate-500">
            {pages.length} of {list.totalPages} pages
          </span>
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? 'Loading…' : 'Load more'}
          </button>
          {loadError && <span className="text-red-700">{loadError}</span>}
        </div>
      )}

      {creating === 'page' && (
        <CreatePageDialog
          site={site}
          templates={newPage.templates}
          initialTemplate={pageDraft?.template ?? newPage.initial}
          initialName={pageDraft?.name}
          starters={newPage.starters ?? []}
          defaultStarters={newPage.defaultStarters}
          folders={folders}
          folder={pageDraft ? pageDraft.folder : (currentFolder?.id ?? null)}
          onClose={closeCreating}
          onStartAi={ai ? (draft) => switchPageDialog('page-ai', draft) : undefined}
        />
      )}
      {creating === 'page-ai' && ai && (
        <AiPageDialog
          site={site}
          templates={newPage.aiTemplates ?? []}
          initial={
            pageDraft ?? {
              name: '',
              template: newPage.initial,
              folder: currentFolder?.id ?? null,
            }
          }
          folders={folders}
          topics={aiTopics}
          starters={newPage.starters ?? []}
          onClose={closeCreating}
          onStartBlank={(draft) => switchPageDialog('page', draft)}
        />
      )}
      {creating === 'author' && (
        <CreateAuthorDialog site={site} onClose={() => setCreating(null)} />
      )}
      {creating === 'folder' && (
        <CreateFolderDialog
          site={site}
          folders={folders}
          parent={currentFolder?.id ?? null}
          onClose={() => setCreating(null)}
        />
      )}
      {renaming && (
        <RenameDialog
          siteId={site.id}
          source={renaming}
          onDone={(result) => renamed(renaming, result)}
          onClose={() => setRenaming(null)}
        />
      )}
      {duplicating && (
        <DuplicateDialog
          siteId={site.id}
          source={duplicating}
          folders={folders}
          onDone={(result) => duplicated(duplicating, result)}
          onClose={() => setDuplicating(null)}
        />
      )}
      {bulk && (
        <BulkDialog
          action={bulk}
          pages={chosen.filter((row) => row.collection !== 'folders').length}
          folders={chosen.filter((row) => row.collection === 'folders').length}
          folderOptions={folders}
          movingFolders={list.folders
            .filter((folder) => selected.has(`folders:${folder.id}`))
            .map((folder) => folder.path ?? '')}
          onConfirm={(folder) => runBulk(bulk, folder)}
          onClose={() => setBulk(null)}
        />
      )}
    </main>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs font-semibold text-slate-600">
      <span className="mb-1 block">{label}</span>
      <select className={SELECT} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const STATUS_DOT: Record<ContentStatus, string> = {
  published: 'bg-emerald-500',
  changed: 'bg-amber-400 ring-2 ring-amber-200',
  draft: 'border-2 border-slate-300 bg-white',
};

function PageLine({
  page,
  siteSlug,
  siteWide,
  template,
  selected,
  onSelect,
  favorite,
  onStar,
  now,
}: {
  page: PageRow;
  siteSlug: string;
  siteWide: boolean;
  template: string;
  selected: boolean;
  onSelect: () => void;
  favorite: boolean;
  /** Null: no favourite (authors). */
  onStar: (() => void) | null;
  now: number;
}) {
  return (
    <tr className={selected ? 'bg-teal-50/60' : 'hover:bg-slate-50'}>
      <td className="py-3 pl-4">
        <input
          type="checkbox"
          aria-label={`Select ${page.name}`}
          className="size-4 accent-teal-700"
          checked={selected}
          onChange={onSelect}
        />
      </td>
      <td className="py-3">
        <span
          title={STATUS_LABELS[page.status]}
          className={`block size-3 rounded-full ${STATUS_DOT[page.status]}`}
        >
          <span className="sr-only">{STATUS_LABELS[page.status]}</span>
        </span>
      </td>
      <td className="py-3">
        <Link
          href={editorHref(siteSlug, page.id, page.path, page.collection ?? 'pages')}
          className="font-medium text-[#1b2440] hover:text-teal-700"
        >
          {page.name}
        </Link>
        <div className="text-xs text-slate-500">
          {siteWide ? page.path : page.slug ? `/${page.slug}` : page.path}
        </div>
      </td>
      <td className="py-3 text-slate-600">{template}</td>
      <td className="py-3 pr-6 text-right tabular-nums text-slate-500">{formatBytes(page.size)}</td>
      <td className="py-3 text-slate-500">{timeAgo(page.updatedAt, now)}</td>
      <td className="py-3">
        <Editor editor={page.lastEditor} />
      </td>
      <td className="py-3 pr-4">
        {onStar && (
          <button
            type="button"
            onClick={onStar}
            aria-pressed={favorite}
            aria-label={favorite ? `Unstar ${page.name}` : `Star ${page.name}`}
            className={`rounded p-1 ${favorite ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'}`}
          >
            <Icon name="star" filled width={18} height={18} />
          </button>
        )}
      </td>
    </tr>
  );
}

function Editor({ editor }: { editor: { name: string } | null }) {
  if (!editor) return <span className="text-slate-400">—</span>;
  return (
    <span title={editor.name} className="inline-flex">
      <Avatar initials={initialsOf(editor.name, editor.name)} size="sm" />
      <span className="sr-only">{editor.name}</span>
    </span>
  );
}
