import Image from 'next/image';
import type { ReactNode } from 'react';

import { humanizeTag, listingHref, type ListingArticle } from '@/lib/content/listings';
import { proxyImage } from '@/utils/proxyImage';

/**
 * The knowledge hub: hero, then its article lists. With ?tag= (or when it has no lists) it shows
 * the tag navigation and a grid of the tag's articles instead.
 */
export type KnowledgeViewProps = {
  hero?: ReactNode;
  /** The page's own path, e.g. "knowledge" (tag links point back to it). */
  basePath: string;
  activeTag?: string;
  tags: string[];
  /** The page's article lists, already rendered; empty when it has none. */
  listings: ReactNode[];
  /** The grid shown when filtering by tag (or when there are no lists). */
  gridArticles: ListingArticle[];
};

const tagClass = (active: boolean) =>
  `rounded-full border px-6 py-3 transition-all ${active ? 'bg-primary-600 border-primary-600 text-white' : 'text-neutrals-600 border-neutrals-200 hover:border-primary-400 bg-white'}`;

export default function KnowledgeView({ hero, ...body }: KnowledgeViewProps) {
  return (
    <>
      <article className="archivePage">
        {hero}

        <KnowledgeBody {...body} />
      </article>
    </>
  );
}

/** The hub without its hero: what the Article hub block renders (dynamic-pages.md §3). */
export function KnowledgeBody({
  basePath,
  activeTag,
  tags,
  listings,
  gridArticles,
}: Omit<KnowledgeViewProps, 'hero'>) {
  const renderListings = listings.length > 0;

  return (
    <div className="bg-neutrals-100 py-[64px]">
      <div className="container mx-auto max-w-7xl px-4 md:px-6">
        {!renderListings || activeTag ? (
          <nav aria-label="Archive categories" className="mb-[48px]">
            <ul className="flex flex-wrap justify-center gap-3" role="list">
              <li>
                <a
                  href={listingHref(basePath)}
                  aria-current={!activeTag ? 'page' : undefined}
                  className={tagClass(!activeTag)}
                >
                  All Blogs
                </a>
              </li>
              {tags.map((tag) => (
                <li key={tag}>
                  <a
                    href={listingHref(basePath, tag)}
                    aria-current={tag === activeTag ? 'page' : undefined}
                    className={tagClass(tag === activeTag)}
                  >
                    {humanizeTag(tag)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {renderListings && !activeTag ? (
          <div className="space-y-[32px]">{listings}</div>
        ) : (
          <section className="archiveContent">
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="list">
              {gridArticles.map((article) => (
                <li key={article.key}>
                  <ArticleCard article={article} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function ArticleCard({ article }: { article: ListingArticle }) {
  return (
    <article className="group border-neutrals-100 flex flex-col gap-4 rounded-3xl border bg-white p-2 transition-all hover:shadow-lg">
      <a href={article.path} className="flex w-full flex-col gap-4">
        {article.imageUrl && (
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
            <Image
              src={proxyImage(article.imageUrl)}
              alt={article.imageAlt || ''}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-2">
            <h4 className="group-hover:text-primary-400 line-clamp-2 text-lg leading-snug font-bold transition-colors">
              {article.title}
            </h4>
            <span className="text-neutrals-400 group-hover:text-primary-400 shrink-0 transition-all">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M1 13L13 1M13 1H4M13 1V10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
          {article.lastUpdated && (
            <time className="text-neutrals-400 block text-xs">
              {new Date(article.lastUpdated).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </time>
          )}
          {article.excerpt && (
            <p className="text-neutrals-500 mt-3 line-clamp-2 text-sm leading-relaxed">
              {article.excerpt}
            </p>
          )}
        </div>
      </a>
    </article>
  );
}
