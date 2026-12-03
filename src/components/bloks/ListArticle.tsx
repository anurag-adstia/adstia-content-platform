import { storyblokEditable } from "@storyblok/react";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import { ArchiveArticle, ListArticleBlok } from "@/components/pages/Knowledge.types";
import Image from "next/image";
import { formatDateEST } from "@/lib/schema.utils";
import { ArrowTopRight } from "@/icons";
import { proxyImage } from "@/utils/proxyImage";

interface ListArticleProps {
  blok: ListArticleBlok;
  baseSlug?: string;
}

export default async function ListArticle({ blok, baseSlug = "knowledge" }: ListArticleProps) {
  const storyblokApi = getStoryblokApi();

  let articles: ArchiveArticle[] = [];
  try {
    const { data } = await storyblokApi.get("cdn/stories", {
      version: STORYBLOK_VERSION,
      with_tag: blok.tag,
      per_page: 12,
      sort_by: "first_published_at:desc",
    } as any);
    articles = (data.stories || []).map(mapStoryToArticle);
  } catch (error) {
    console.error(`Error fetching articles for tag "${blok.tag}" in ListArticle:`, error);
  }

  if (articles.length === 0) {
    return (
      <div className="text-neutrals-400 border-neutrals-200 rounded-xl border border-dashed py-10 text-center">
        No articles found for tag: {blok.tag}
      </div>
    );
  }

  return (
    <section className="listingSection" {...storyblokEditable(blok)}>
      <div className="mb-8 flex items-end justify-between">
        <h2 className="headingMD md:headingLG">{blok.title}</h2>
        <a
          href={`/${baseSlug}?tag=${blok.tag}`}
          className="text-primary-600 hover:text-primary-400 flex items-center gap-1 font-medium hover:underline"
        >
          View All <span className="text-lg">→</span>
        </a>
      </div>

      {blok.layout === "featured" && <FeaturedLayout articles={articles} />}
      {blok.layout === "grid" && <GridLayout articles={articles} />}
      {blok.layout === "list" && <ListLayout articles={articles} />}
    </section>
  );
}

function mappingLayoutCount(layout: string) {
  switch (layout) {
    case "grid":
      return 6;
    case "list":
      return 6;
    default:
      return 6;
  }
}

function mapStoryToArticle(story: any): ArchiveArticle {
  return {
    uuid: story.uuid,
    fullSlug: story.full_slug,
    title: story.content.title || story.name,
    excerpt: story.content.excerpt,
    seoImage: story.content.seoImage?.filename
      ? {
        filename: story.content.seoImage.filename,
        alt: story.content.seoImage.alt || story.content.title || story.name,
      }
      : undefined,
    lastUpdated:
      story.content.lastEditorialUpdate || story.published_at || story.first_published_at,
  };
}

function ArticleCard({
  article,
  variant = "vertical",
  showBorder = true,
}: {
  article: ArchiveArticle;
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
        {article.seoImage?.filename && (
          <div
            className={`${isHorizontal ? "h-[72px] w-[100px] shrink-0" : "aspect-video w-full"} relative overflow-hidden rounded-2xl`}
          >
            <Image
              src={proxyImage(article.seoImage.filename)}
              alt={article.seoImage.alt || ""}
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
          {(() => {
            const formatted = formatDateEST(article.lastUpdated);
            return formatted ? (
              <time className="text-neutrals-400 block text-xs">{formatted}</time>
            ) : null;
          })()}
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

function FeaturedLayout({ articles }: { articles: ArchiveArticle[] }) {
  const [featured, ...others] = articles;
  return (
    <div className="border-neutrals-100 grid items-start gap-2 md:gap-8 rounded-3xl border bg-white p-2 shadow-sm lg:grid-cols-2">
      {featured && (
        <article className="group relative aspect-video w-full overflow-hidden rounded-3xl">
          <a href={`/${featured.fullSlug}`} className="relative block h-full">
            {featured.seoImage?.filename && (
              <Image
                src={proxyImage(featured.seoImage.filename)}
                alt={featured.seoImage.alt || ""}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/90 via-black/40 to-transparent p-8 text-white">
              <h3 className="headingSM md:headingMD mb-2 text-white">{featured.title}</h3>
              {(() => {
                const formatted = formatDateEST(featured.lastUpdated);
                return formatted ? (
                  <time className="text-xs text-white opacity-70">{formatted}</time>
                ) : null;
              })()}
            </div>
          </a>
        </article>
      )}
      <div className="divide-neutrals-100 divide-y divide-[#ebecee]">
        {others.map((article) => (
          <ArticleCard
            key={article.uuid}
            article={article}
            variant="horizontal"
            showBorder={false}
          />
        ))}
      </div>
    </div>
  );
}

function GridLayout({ articles }: { articles: ArchiveArticle[] }) {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <ArticleCard key={article.uuid} article={article} />
      ))}
    </div>
  );
}

function ListLayout({ articles }: { articles: ArchiveArticle[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {articles.map((article) => (
        <ArticleCard key={article.uuid} article={article} variant="horizontal" />
      ))}
    </div>
  );
}
