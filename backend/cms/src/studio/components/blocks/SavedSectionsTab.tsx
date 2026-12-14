'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { DANGER_BUTTON, FORM_INPUT, Modal } from '@/studio/components/shell/Modal';
import type { LibrarySaved } from '@/studio/lib/saved';
import { deleteSavedSection, renameSavedSection } from '@/studio/saved-actions';

/** "9 Dec 2026": fixed locale and UTC, so the server's render and the browser's agree. */
const when = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * The Block library's Saved sections tab (studio-admin.md §19.3): the site's saved blocks and
 * Section groups, what is inside them, where they fit; rename and delete.
 */
export function SavedSectionsTab({ saved, header }: { saved: LibrarySaved[]; header: ReactNode }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return saved.filter((row) => !q || row.name.toLowerCase().includes(q));
  }, [saved, search]);
  const current = saved.find((row) => row.id === selected) ?? null;

  const open = (row: LibrarySaved) => {
    setSelected(row.id);
    setName(row.name);
    setError(null);
  };
  const rename = async () => {
    if (!current || name.trim() === current.name) return;
    setBusy(true);
    setError(null);
    const result = await renameSavedSection(current.id, name).catch(() => null);
    setBusy(false);
    if (!result?.ok) return setError(result?.message ?? 'The CMS cannot be reached. Try again.');
    router.refresh();
  };
  const remove = async () => {
    if (!current) return;
    setBusy(true);
    setError(null);
    const result = await deleteSavedSection(current.id).catch(() => null);
    setBusy(false);
    setConfirming(false);
    if (!result?.ok) return setError(result?.message ?? 'The CMS cannot be reached. Try again.');
    setSelected(null);
    router.refresh();
  };

  return (
    <div className="flex min-h-screen">
      <main className="mx-auto max-w-7xl flex-1 px-10 py-12">
        {header}
        <p className="mt-4 text-sm text-slate-500">
          Blocks and Section groups saved for reuse. In the editor, use “Save as section…” in a
          block’s or Section group’s ⋯ menu; add one from <strong>+</strong> under Saved sections.
          Adding places a copy: changing a saved section does not change pages that use it.
        </p>
        <label className="mt-4 flex max-w-xl items-center gap-2 rounded-md border border-slate-300 bg-surface px-3 focus-within:border-teal-600">
          <Icon name="search" width={18} height={18} className="text-slate-400" />
          <input
            type="search"
            aria-label="Search saved sections"
            placeholder="Search by name…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full py-2 text-sm outline-none"
          />
        </label>

        {shown.length === 0 ? (
          <p className="mt-16 text-center text-sm text-slate-500">
            {saved.length ? 'No saved section matches.' : 'Nothing saved yet.'}
          </p>
        ) : (
          <table className="mt-6 w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-2 font-semibold">Name</th>
                <th className="py-2 font-semibold">What</th>
                <th className="py-2 font-semibold">Contents</th>
                <th className="py-2 font-semibold">Saved by</th>
                <th className="py-2 text-right font-semibold">Changed</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.id}
                  aria-selected={row.id === selected}
                  className={`border-b border-slate-100 ${row.id === selected ? 'bg-teal-50' : 'hover:bg-slate-50'}`}
                >
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => open(row)}
                      className="text-left font-medium text-slate-900 hover:text-teal-800"
                    >
                      {row.name}
                    </button>
                    {!row.insertable && (
                      <span className="block text-xs text-amber-700">Can no longer be added</span>
                    )}
                  </td>
                  <td className="py-2.5 text-slate-600">{row.summary.split(' · ')[0]}</td>
                  <td className="max-w-80 truncate py-2.5 text-slate-600">{row.contents || '—'}</td>
                  <td className="py-2.5 text-slate-600">{row.savedBy ?? '—'}</td>
                  <td className="py-2.5 text-right text-slate-600">{when(row.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>

      {current && (
        <aside
          aria-label="Saved section details"
          className="sticky top-0 flex h-screen w-96 shrink-0 flex-col border-l border-slate-200 bg-surface"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
            <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{current.name}</h2>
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
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void rename();
              }}
            >
              <label className="mb-1 block font-semibold text-slate-700" htmlFor="saved-name">
                Name
              </label>
              <div className="flex gap-2">
                <input
                  id="saved-name"
                  required
                  maxLength={120}
                  className={FORM_INPUT}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <button
                  type="submit"
                  disabled={busy || !name.trim() || name.trim() === current.name}
                  className="rounded-md border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 disabled:text-slate-400"
                >
                  Rename
                </button>
              </div>
            </form>
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">What it is</h3>
              <p className="text-slate-600">{current.summary}</p>
              <p className="mt-1 text-xs text-slate-500">
                Saved by {current.savedBy ?? 'someone'} · changed {when(current.updatedAt)}
              </p>
            </section>
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">Contents</h3>
              <p className="text-slate-600">{current.contents || 'No blocks inside.'}</p>
            </section>
            <section>
              <h3 className="mb-1 font-semibold text-slate-700">Can be added to</h3>
              {current.where.length ? (
                <ul className="list-disc space-y-0.5 pl-5 text-slate-600">
                  {current.where.map((place) => (
                    <li key={place}>{place}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-amber-700">
                  Nowhere any more: its block or list was changed in the code since it was saved.
                </p>
              )}
            </section>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button
              type="button"
              disabled={!current.canDelete || busy}
              title={
                current.canDelete
                  ? undefined
                  : 'Only a site admin, or whoever saved it, may delete this section.'
              }
              onClick={() => setConfirming(true)}
              className="text-sm font-medium text-red-700 hover:underline disabled:text-slate-400 disabled:no-underline"
            >
              Delete saved section…
            </button>
          </div>
        </aside>
      )}
      {confirming && current && (
        <Modal
          title="Delete saved section?"
          onClose={() => setConfirming(false)}
          onSubmit={() => void remove()}
          actions={
            <button type="submit" disabled={busy} className={DANGER_BUTTON}>
              {busy ? 'Deleting…' : 'Delete'}
            </button>
          }
        >
          <p className="text-sm text-slate-600">
            “{current.name}” will no longer be offered in the editor. Pages that already use a copy
            of it keep it.
          </p>
        </Modal>
      )}
    </div>
  );
}
