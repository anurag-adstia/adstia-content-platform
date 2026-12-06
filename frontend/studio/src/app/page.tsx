import type { Metadata } from 'next';
import Link from 'next/link';

import { requireEditor } from '@/lib/cms';

import { logout } from './actions';

export const metadata: Metadata = { title: 'Pages' };

const updated = (value: string) =>
  new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Opens a page in the editor. Until the content list (studio.md §10) replaces it: the 50 pages
 * the editor can read that changed most recently.
 */
export default async function Home() {
  const { user, cms } = await requireEditor('/');
  const pages = await cms.recentPages(50);
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6">
        <span className="text-sm font-semibold">Adstia Studio</span>
        <form action={logout} className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{user.name || user.email}</span>
          <button type="submit" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            Sign out
          </button>
        </form>
      </header>
      <main className="mx-auto max-w-5xl p-6">
        <h1 className="mb-1 text-xl font-semibold">Pages</h1>
        <p className="mb-4 text-sm text-slate-500">Recently changed pages. Open one to edit it.</p>
        {pages.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-sm text-slate-500">
            There are no pages you can edit yet. Ask a site admin to add you to a site.
          </p>
        ) : (
          <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Template</th>
                <th className="px-4 py-2 font-medium">Last update</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((page) => (
                <tr key={page.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/pages/${page.id}`}
                      className="font-medium text-slate-900 hover:text-teal-700"
                    >
                      {page.name}
                    </Link>
                    <div className="text-xs text-slate-500">{page.path}</div>
                  </td>
                  <td className="px-4 py-2">
                    {page._status === 'published' ? 'Published' : 'Draft'}
                  </td>
                  <td className="px-4 py-2 capitalize">{page.template}</td>
                  <td className="px-4 py-2 text-slate-500">{updated(page.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
