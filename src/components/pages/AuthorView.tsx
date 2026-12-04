import Image from "next/image";
import type { ReactNode } from "react";

import { ArrowTopRight } from "@/icons";
import type { ListingArticle } from "@/lib/content/listings";
import { formatDateEST } from "@/lib/schema.utils";
import { proxyImage } from "@/utils/proxyImage";

/** An author's profile page: photo, name and short bio, longer bio sections, latest posts. */
export type AuthorViewProps = {
  name?: string | null;
  image?: { url: string; alt?: string | null } | null;
  /** Rendered rich text; a section is shown when its value is given (even if empty). */
  shortBio?: ReactNode;
  fullBio?: ReactNode;
  expertise?: ReactNode;
  /** "list" (compact rows) or the card grid. */
  layout?: string | null;
  articles: ListingArticle[];
};

function CardDate({ value }: { value?: string | null }) {
  const formatted = formatDateEST(value ?? undefined);
  return formatted ? (
    <time
      data-date-type="last-updated"
      dateTime={value ?? undefined}
      className="text-muted text-xs"
    >
      {formatted}
    </time>
  ) : null;
}

export default function AuthorView({
  name,
  image,
  shortBio,
  fullBio,
  expertise,
  layout,
  articles,
}: AuthorViewProps) {
  return (
    <>
      <div className="author-info">
        <header className="authorheader bg-primary-50 pt-[134px] pb-[64px]">
          <div className="container mx-auto max-w-4xl px-4 md:px-6">
            <div className="flex items-center gap-[32px]">
              <div className="authorImage">
                {image?.url && (
                  <div className="relative min-h-[128px] min-w-[128px]">
                    <Image
                      src={proxyImage(image.url)}
                      alt={image.alt || name || "Author"}
                      width={128}
                      height={128}
                      priority
                      className="mb-4 rounded-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="authorInfo">
                <h1 className="headingMD mb-6 capitalize">{name || "Author"}</h1>
                <div className="authorShortBio">{shortBio}</div>
              </div>
            </div>
          </div>
        </header>
      </div>
      <div className="mainBlock">
        <div className="container mx-auto flex max-w-7xl flex-col gap-8 px-4 py-[64px] md:px-6">
          {fullBio && (
            <section className="authorBio prose max-w-none">
              <h3 className="headingSM">More About {name}</h3>
              {fullBio}
            </section>
          )}
          {expertise && (
            <section className="authorBio prose max-w-none">
              <h3 className="headingSM">Expertise</h3>
              {expertise}
            </section>
          )}
          {articles.length > 0 && (
            <section className="authorLatestPosts py-[32px">
              <div className="mb-8">
                <h2 className="headingMD font-bold capitalize">{name}&apos;s latest posts</h2>
              </div>

              {layout === "list" ? (
                <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3" role="list">
                  {articles.map((article) => (
                    <li key={article.key}>
                      <a
                        href={`/${article.fullSlug}`}
                        className="group bg-neutrals-100 border-neutrals-100 hover:border-primary-100 relative flex h-full cursor-pointer items-center gap-4 rounded-[20px] border p-4 transition-all duration-300 hover:shadow-lg"
                      >
                        <div className="border-neutrals-50 relative h-[70px] w-[100px] shrink-0 overflow-hidden rounded-[12px] border">
                          {article.imageUrl ? (
                            <Image
                              src={proxyImage(article.imageUrl)}
                              alt={article.title}
                              fill
                              sizes="100px"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                          ) : (
                            <div className="bg-neutrals-50 h-full w-full" />
                          )}
                        </div>
                        <div className="grow pr-8">
                          <h4 className="paragraphMD-bold mb-1 line-clamp-2">{article.title}</h4>
                          <div className="paragraphXS">
                            <CardDate value={article.lastUpdated} />
                          </div>
                        </div>
                        <div className="absolute top-1/2 right-4 -translate-y-1/2">
                          <ArrowTopRight
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="text-neutrals-400 group-hover:text-primary-600 transition-colors"
                          />
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="list">
                  {articles.map((article) => (
                    <li key={article.key} className="flex">
                      <article className="bg-neutrals-50 border-neutrals-200 flex h-full flex-col rounded-3xl border p-4 transition-shadow hover:shadow-lg">
                        <a href={`/${article.fullSlug}`} className="flex h-full flex-col space-y-4">
                          {article.imageUrl && (
                            <div className="relative aspect-video w-full overflow-hidden rounded-[20px]">
                              <Image
                                src={proxyImage(article.imageUrl)}
                                alt={article.imageAlt || ""}
                                fill
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                              />
                            </div>
                          )}
                          <div className="flex grow flex-col space-y-2">
                            <h4 className="headingSM line-clamp-2">{article.title}</h4>
                            <CardDate value={article.lastUpdated} />
                          </div>
                        </a>
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
