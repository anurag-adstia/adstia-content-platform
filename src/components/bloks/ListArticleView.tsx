import Image from "next/image";

import { ArrowTopRight } from "@/icons";
import type { ListingArticle } from "@/lib/content/listings";
import { formatDateEST } from "@/lib/schema.utils";
import { proxyImage } from "@/utils/proxyImage";

/**
 * An article list on the knowledge hub (Storyblok `listarticle`): a title with a "View All"
 * link to the tag's listing, then the articles in a featured, grid or list layout.
 */
export type ListArticleViewProps = {
  title?: string | null;
  tag?: string | null;
  layout?: string | null;
  /** The listing page the "View All" link filters, e.g. "knowledge". */
  baseSlug: string;
  articles: ListingArticle[];
  editable?: Record<string, string>;
};

export default function ListArticleView({
  title,
  tag,
  layout,
  baseSlug,
  articles,
  editable,
}: ListArticleViewProps) {
  if (articles.length === 0) {
    return (
      <div className="text-neutrals-400 border-neutrals-200 rounded-xl border border-dashed py-10 text-center">
        No articles found for tag: {tag}
      </div>
    );
  }

  return (
    <section className="listingSection" {...editable}>
      <div className="mb-8 flex items-end justify-between">
        <h2 className="headingMD md:headingLG">{title}</h2>
        <a
          href={`/${baseSlug}?tag=${tag}`}
          className="text-primary-600 hover:text-primary-400 flex items-center gap-1 font-medium hover:underline"
        >
          View All <span className="text-lg">→</span>
        </a>
      </div>

      {layout === "featured" && <FeaturedLayout articles={articles} />}
      {layout === "grid" && <GridLayout articles={articles} />}
      {layout === "list" && <ListLayout articles={articles} />}
    </section>
  );
}

function CardDate({ value, className }: { value?: string | null; className: string }) {
  const formatted = formatDateEST(value ?? undefined);
  return formatted ? <time className={className}>{formatted}</time> : null;
}

function ArticleCard({
  article,
  variant = "vertical",
  showBorder = true,
}: {
  article: ListingArticle;
  variant?: "vertical" | "horizontal";
  showBorder?: boolean;
}) {
  const isHorizontal = variant === "horizontal";

  return (
    <article
      className={`group transition-all ${showBorder ? "border-neutrals-100 rounded-3xl border bg-white p-2 hover:shadow-lg" : "py-3"} ${isHorizontal ? "flex items-center gap-4" : "flex flex-col gap-4"}`}
    >
      <a
        href={`/${article.fullSlug}`}
        className={`flex ${isHorizontal ? "w-full items-center gap-2" : "w-full flex-col gap-4"}`}
      >
        {article.imageUrl && (
          <div
            className={`${isHorizontal ? "h-[72px] w-[100px] shrink-0" : "aspect-video w-full"} relative overflow-hidden rounded-2xl`}
          >
            <Image
              src={proxyImage(article.imageUrl)}
              alt={article.imageAlt || ""}
              fill
              sizes={isHorizontal ? "100px" : "(max-width: 768px) 100vw, 33vw"}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-2">
            <h4
              className={`group-hover:text-primary-400 line-clamp-2 leading-snug font-bold transition-colors ${isHorizontal ? "text-[15px]" : "text-lg"}`}
            >
              {article.title}
            </h4>
            <span className="text-neutrals-400 group-hover:text-primary-400 shrink-0 transition-all">
              <ArrowTopRight />
            </span>
          </div>
          <CardDate value={article.lastUpdated} className="text-neutrals-400 block text-xs" />
          {!isHorizontal && article.excerpt && (
            <p className="text-neutrals-500 mt-3 line-clamp-2 text-sm leading-relaxed">
              {article.excerpt}
            </p>
          )}
        </div>
      </a>
    </article>
  );
}

function FeaturedLayout({ articles }: { articles: ListingArticle[] }) {
  const [featured, ...others] = articles;
  return (
    <div className="border-neutrals-100 grid items-start gap-2 rounded-3xl border bg-white p-2 shadow-sm md:gap-8 lg:grid-cols-2">
      {featured && (
        <article className="group relative aspect-video w-full overflow-hidden rounded-3xl">
          <a href={`/${featured.fullSlug}`} className="relative block h-full">
            {featured.imageUrl && (
              <Image
                src={proxyImage(featured.imageUrl)}
                alt={featured.imageAlt || ""}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/90 via-black/40 to-transparent p-8 text-white">
              <h3 className="headingSM md:headingMD mb-2 text-white">{featured.title}</h3>
              <CardDate value={featured.lastUpdated} className="text-xs text-white opacity-70" />
            </div>
          </a>
        </article>
      )}
      <div className="divide-neutrals-100 divide-y divide-[#ebecee]">
        {others.map((article) => (
          <ArticleCard
            key={article.key}
            article={article}
            variant="horizontal"
            showBorder={false}
          />
        ))}
      </div>
    </div>
  );
}

function GridLayout({ articles }: { articles: ListingArticle[] }) {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <ArticleCard key={article.key} article={article} />
      ))}
    </div>
  );
}

function ListLayout({ articles }: { articles: ListingArticle[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {articles.map((article) => (
        <ArticleCard key={article.key} article={article} variant="horizontal" />
      ))}
    </div>
  );
}
