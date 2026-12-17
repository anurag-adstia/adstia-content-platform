'use client';

import type { PageRow } from '@adstia/sdk';
import { useEffect, useRef, useState } from 'react';

import { drawerPages } from '@/studio/editor-actions';
import { Icon } from '@/studio/components/shell/icons';
import { button } from '@/studio/components/ui';

const DOT = {
  published: 'bg-emerald-500',
  changed: 'bg-amber-400',
  draft: 'border-2 border-slate-300 bg-surface',
} as const;

/** Content (studio-admin.md §13): jump to another page of the site. */
export function ContentDrawer({
  siteId,
  pageId,
  onOpen,
  onClose,
}: {
  siteId: number;
  pageId: number;
  onOpen: (id: number, path: string | null) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [state, setState] = useState<PageRow[] | 'loading' | 'failed'>('loading');
  const request = useRef(0);
  useEffect(() => {
    const id = ++request.current;
    const timer = setTimeout(
      async () => {
        const result = await drawerPages(siteId, search).catch(() => ({ ok: false as const }));
        if (id === request.current) setState(result.ok ? result.pages : 'failed');
      },
      search ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [siteId, search]);

  return (
    <aside
      aria-label="Content"
      className="flex w-80 shrink-0 flex-col border-r border-slate-200 bg-surface"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold">Content</h2>
        <button
          type="button"
          aria-label="Close content"
          onClick={onClose}
          className={button({ variant: 'ghost', size: 'sm', icon: true })}
        >
          <Icon name="close" width={16} height={16} />
        </button>
      </div>
      <div className="p-3">
        <label className="flex items-center gap-2 rounded-md border border-slate-300 px-2.5 focus-within:border-teal-600">
          <Icon name="search" width={16} height={16} className="text-slate-400" />
          <input
            autoFocus
            type="search"
            aria-label="Search pages"
            placeholder="Search pages…"
            value={search}
            onChange={(event) => {
              setState('loading');
              setSearch(event.target.value);
            }}
            className="w-full py-1.5 text-sm outline-none"
          />
        </label>
        <p className="mt-2 text-xs text-slate-500">
          {search.trim().length >= 2 ? 'Results' : 'Recently changed'}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        {state === 'loading' && <p className="px-4 text-sm text-slate-400">Loading…</p>}
        {state === 'failed' && (
          <p className="px-4 text-sm text-red-700">The pages could not be loaded.</p>
        )}
        {Array.isArray(state) && state.length === 0 && (
          <p className="px-4 text-sm text-slate-500">Nothing found.</p>
        )}
        {Array.isArray(state) && (
          <ul>
            {state.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  aria-current={page.id === pageId ? 'page' : undefined}
                  onClick={() => page.id !== pageId && onOpen(page.id, page.path ?? null)}
                  className={`flex w-full items-center gap-2.5 px-4 py-2 text-left hover:bg-slate-50 ${
                    page.id === pageId ? 'bg-teal-50' : ''
                  }`}
                >
                  <span className={`size-2.5 shrink-0 rounded-full ${DOT[page.status]}`} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-slate-900">{page.name}</span>
                    <span className="block truncate text-xs text-slate-500">{page.path}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
