import type { ReactNode } from "react";

import { humanizeTag, listingHref, type ListingArticle } from "@/lib/content/listings";
import { proxyImage } from "@/utils/proxyImage";

/** The tag archive: hero, tag navigation, then the (filtered) articles as an ItemList. */
export type ArchiveViewProps = {
  hero?: ReactNode;
  /** The page's own path, e.g. "archive" (tag links point back to it). */
  baseSlug: string;
  activeTag?: string;
  tags: string[];
  articles: ListingArticle[];
};

const tagClass = (active: boolean) =>
  `tab rounded-4xl p-4 transition-all ${active ? "bg-primary-400 text-neutrals-50" : ""}`;

export default function ArchiveView({
  hero,
  baseSlug,
  activeTag,
  tags,
  articles,
}: ArchiveViewProps) {
  return (
    <>
      <article className="archivePage">
        {hero && <header className="heroSection">{hero}</header>}

        <div className="bg-neutrals-100 py-[64px]">
          <div className="container mx-auto max-w-7xl px-4 md:px-6">
            <nav aria-label="Archive categories" className="mb-8">
              <ul className="flex flex-wrap justify-center gap-3" role="list">
                <li>
                  <a
                    href={listingHref(baseSlug)}
                    aria-current={!activeTag ? "page" : undefined}
                    className={tagClass(!activeTag)}
                  >
                    All Blogs
                  </a>
                </li>

                {tags.map((tag) => (
                  <li key={tag}>
                    <a
                      href={listingHref(baseSlug, tag)}
                      aria-current={tag === activeTag ? "page" : undefined}
                      className={tagClass(tag === activeTag)}
                    >
                      {humanizeTag(tag)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <section
              className="archiveContent space-y-12"
              itemScope
              itemType="https://schema.org/ItemList"
            >
              <meta itemProp="itemListOrder" content="Descending" />
              <meta itemProp="numberOfItems" content={articles.length.toString()} />

              <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" role="list">
                {articles.map((article, index) => (
                  <li
                    key={article.key}
                    itemProp="itemListElement"
                    itemScope
                    itemType="https://schema.org/ListItem"
                  >
                    <meta itemProp="position" content={(index + 1).toString()} />

                    <article
                      itemScope
                      itemType="https://schema.org/BlogPosting"
                      className="bg-neutrals-50 border-neutrals-200 rounded-3xl border p-4"
                    >
                      <a href={`/${article.fullSlug}`} itemProp="url" className="block space-y-1">
                        {article.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element -- markup as on Storyblok
                          <img
                            src={proxyImage(article.imageUrl)}
                            alt={article.imageAlt ?? undefined}
                            width={360}
                            height={200}
                            loading="lazy"
                            className="aspect-video w-full rounded-3xl object-cover"
                          />
                        )}
                        <h4 itemProp="headline" className="headingSM">
                          {article.title}
                        </h4>

                        {article.lastUpdated && (
                          <time
                            itemProp="dateModified"
                            dateTime={article.lastUpdated}
                            className="text-muted text-xs"
                            data-date-type="last-updated"
                          >
                            Updated {new Date(article.lastUpdated).toLocaleDateString()}
                          </time>
                        )}

                        {article.excerpt && (
                          <p itemProp="description" className="text-muted text-sm">
                            {article.excerpt}
                          </p>
                        )}
                      </a>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </article>
    </>
  );
}
