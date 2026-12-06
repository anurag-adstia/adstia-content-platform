import type { Metadata } from 'next';
import Link from 'next/link';

import { requestTime } from '@/lib/request-time';
import { requireSite } from '@/lib/site-server';
import { timeAgo } from '@/lib/sites';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { site } = await requireSite(slug, `/sites/${slug}`);
  return { title: site.name };
}

/**
 * A site's home. Until the dashboard (studio-admin.md §4, step A2) and the content list (§5,
 * step A3) replace it: the site's 50 most recently changed pages.
 */
export default async function SiteHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { cms, site } = await requireSite(slug, `/sites/${slug}`);
  const pages = await cms.findDocuments('pages', {
    where: { site: { equals: site.id } },
    select: ['name', 'path', 'template', '_status', 'updatedAt'],
    sort: '-updatedAt',
    limit: 50,
  });
  const now = requestTime();
  return (
    <main className="mx-auto max-w-6xl px-10 py-12">
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-[#1b2440]">{site.name}</h1>
      <p className="mb-8 text-sm text-slate-500">Recently changed pages</p>
      <table className="w-full text-sm">
        <thead className="text-left text-slate-500">
          <tr className="border-b border-slate-200">
            <th className="py-3 font-medium">Name</th>
            <th className="py-3 font-medium">Status</th>
            <th className="py-3 font-medium">Template</th>
            <th className="py-3 font-medium">Last update</th>
          </tr>
        </thead>
        <tbody>
          {pages.map((page) => (
            <tr key={String(page.id)} className="border-b border-slate-100 hover:bg-slate-50">
              <td className="py-3">
                <Link
                  href={`/sites/${site.slug}/pages/${String(page.id)}`}
                  className="font-medium text-[#1b2440] hover:text-teal-700"
                >
                  {String(page.name)}
                </Link>
                <div className="text-slate-500">{String(page.path ?? '')}</div>
              </td>
              <td className="py-3">{page._status === 'published' ? 'Published' : 'Draft'}</td>
              <td className="py-3 capitalize">{String(page.template)}</td>
              <td className="py-3 text-slate-500">{timeAgo(String(page.updatedAt), now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
