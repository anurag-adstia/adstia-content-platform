'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useMemo, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import type { LibraryBlock } from '@/studio/lib/blockLibrary';
import { editorHref } from '@/studio/lib/content';
import type { LibrarySaved } from '@/studio/lib/saved';

import { SavedSectionsTab } from './SavedSectionsTab';

type Use = 'all' | 'used' | 'unused';
type Sort = 'name' | 'usage';

/**
 * The Block library (studio-admin.md §15): every block, with where it can be added, its fields
 * and the site's pages that use it. Read-only: blocks are defined in code.
 */
export function BlockLibraryView({
  siteSlug,
  blocks,
  pageCount,
  saved = [],
  initialTab = 'blocks',
}: {
  siteSlug: string;
  blocks: LibraryBlock[];
  pageCount: number;
  /** The site's saved sections (§19.3). */
  saved?: LibrarySaved[];
  /** From the address (?tab=saved), so a link can open the Saved sections tab. */
  initialTab?: 'blocks' | 'saved';
}) {
  const [tab, setTab] = useState<'blocks' | 'saved'>(initialTab);
  const [search, setSearch] = useState('');
  const [use, setUse] = useState<Use>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [selected, setSelected] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = blocks.filter(
      (block) =>
        (!q || block.label.toLowerCase().includes(q) || block.slug.toLowerCase().includes(q)) &&
        (use === 'all' || (use === 'used') === block.pages.length > 0),
    );
    return sort === 'usage' ? [...list].sort((a, b) => b.pages.length - a.pages.length) : list;
  }, [blocks, search, use, sort]);
  const current = blocks.find((block) => block.slug === selected) ?? null;
  const unused = blocks.filter((block) => block.pages.length === 0).length;

  const switchTo = (next: 'blocks' | 'saved') => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === 'saved') url.searchParams.set('tab', 'saved');
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url);
  };
  const header = (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-ink">Block library</h1>
      <div
        role="tablist"
        aria-label="Block library"
        className="mt-4 flex gap-1 border-b border-slate-200"
      >
        {(
          [
            ['blocks', `Blocks (${blocks.length})`],
            ['saved', `Saved sections (${saved.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => switchTo(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === key
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
  if (tab === 'saved') return <SavedSectionsTab saved={saved} header={header} />;

  return (
    <div className="flex min-h-screen">
      <main className="mx-auto max-w-7xl flex-1 px-10 py-12">
        {header}
        <p className="mt-4 text-sm text-slate-500">
          {blocks.length} blocks, {unused} not used on any of the site’s {pageCount} pages. Blocks
          are defined in code; ask a developer for a new one.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <label className="flex min-w-64 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-surface px-3 focus-within:border-teal-600">
            <Icon name="search" width={18} height={18} className="text-slate-400" />
            <input
              type="search"
              aria-label="Search blocks"
              placeholder="Search by name…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full py-2 text-sm outline-none"
            />
          </label>
          <select
            aria-label="Use"
            value={use}
            onChange={(event) => setUse(event.target.value as Use)}
            className="rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm"
          >
            <option value="all">All blocks</option>
            <option value="used">Used</option>
            <option value="unused">Not used</option>
          </select>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as Sort)}
            className="rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm"
          >
            <option value="name">Name</option>
            <option value="usage">Most used</option>
          </select>
        </div>

        {shown.length === 0 ? (
          <p className="mt-16 text-center text-sm text-slate-500">No blocks match.</p>
        ) : (
          <table className="mt-6 w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-2 font-semibold">Block</th>
                <th className="py-2 font-semibold">Can be added to</th>
                <th className="py-2 font-semibold">Fields</th>
                <th className="py-2 text-right font-semibold">Used on</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((block) => (
                <tr
                  key={block.slug}
                  aria-selected={block.slug === selected}
                  className={`border-b border-slate-100 ${block.slug === selected ? 'bg-teal-50' : 'hover:bg-slate-50'}`}
                >
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelected(block.slug)}
                      className="text-left font-medium text-slate-900 hover:text-teal-800"
                    >
                      {block.label}
                      <span className="block font-mono text-xs font-normal text-slate-400">
                        {block.slug}
                      </span>
                    </button>
                  </td>
                  <td className="max-w-80 truncate py-2.5 text-slate-600">
                    {block.places.join(', ') || '—'}
                  </td>
                  <td className="py-2.5 text-slate-600">{block.fields.length}</td>
                  <td
                    className={`py-2.5 text-right ${block.pages.length ? 'text-slate-800' : 'text-slate-400'}`}
                  >
                    {block.pages.length
                      ? `${block.pages.length} ${block.pages.length === 1 ? 'page' : 'pages'}`
                      : 'Not used'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>

      {current && (
        <aside
          aria-label="Block details"
          className="sticky top-0 flex h-screen w-96 shrink-0 flex-col border-l border-slate-200 bg-surface"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{current.label}</h2>
            <button
              type="button"
              aria-label="Close details"
              onClick={() => setSelected(null)}
              className="rounded px-2 text-lg text-slate-500 hover:bg-slate-100"
            >
              ×
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm">
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">Can be added to</h3>
              {current.places.length ? (
                <ul className="list-disc space-y-0.5 pl-5 text-slate-600">
                  {current.places.map((place) => (
                    <li key={place}>{place}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">No list takes this block.</p>
              )}
            </section>
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">Fields</h3>
              <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                {current.fields.map((field, index) => (
                  <li key={index} className="flex justify-between gap-2 px-3 py-1.5">
                    <span className="text-slate-800">
                      {field.label}
                      {field.required && <span className="text-red-600"> *</span>}
                    </span>
                    <span className="text-xs text-slate-500">{field.type}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">
                Used on {current.pages.length} {current.pages.length === 1 ? 'page' : 'pages'}
              </h3>
              {current.pages.length ? (
                <ul aria-label="Pages using this block" className="space-y-1">
                  {current.pages.map((page) => (
                    <li key={page.id}>
                      <Link
                        href={editorHref(siteSlug, page.id, page.path)}
                        className="block rounded px-2 py-1 hover:bg-slate-50"
                      >
                        <span className="block text-slate-800">{page.name}</span>
                        {page.path && (
                          <span className="block text-xs text-slate-500">{page.path}</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">No page of this site uses it yet.</p>
              )}
            </section>
          </div>
        </aside>
      )}
    </div>
  );
}
