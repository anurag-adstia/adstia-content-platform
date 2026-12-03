import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import { KnowledgeBlok } from "./Knowledge.types";
import { generateBreadcrumbSchema, BreadcrumbItem } from "@/lib/schema.utils";
import JsonLd from "@/components/ui/JsonLd";
import Image from "next/image";
import { proxyImage } from "@/utils/proxyImage";

interface ArchiveArticle {
  uuid: string;
  fullSlug: string;
  title: string;
  excerpt?: string;
  lastUpdated?: string;
  seoImage?: {
    filename: string;
    alt?: string;
  };
}

const EXCLUDE_PREFIX = "exclude";

function humanize(tag: string) {
  return tag.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

function buildArchiveHref(baseSlug: string, tag?: string, page?: number) {
  const params = new URLSearchParams();
  if (tag) params.set("tag", tag);
  if (page && page > 1) params.set("page", String(page));

  return params.toString() ? `/${baseSlug}?${params}` : `/${baseSlug}`;
}

export default async function Page({
  blok,
  searchParams,
}: {
  blok: KnowledgeBlok;
  searchParams?: { tag?: string; page?: string };
}) {
  const storyblokApi = getStoryblokApi();

  const activeTag = searchParams?.tag;
  const currentPage = Number(searchParams?.page || 1);
  const baseSlug = (blok as any).fullSlug || "";
  const currentUuid = (blok as any).uuid || (blok as any)._uid;

  // Fetch tags for the navigation
  const { data: tagData } = await storyblokApi.get("cdn/tags");
  const visibleTags: string[] = tagData.tags
    .filter(
      (tag: any) => tag.name && !tag.name.startsWith(EXCLUDE_PREFIX) && tag.taggings_count > 0
    )
    .map((tag: any) => tag.name);

  // If articleListing is present, we render those blocks
  const renderListings = blok.articleListing && blok.articleListing.length > 0;

  // Fetch articles for the default archive view (fallback or if a tag is active)
  const { data: archiveData }: any = await storyblokApi
    .get("cdn/stories", {
      version: STORYBLOK_VERSION,
      ...(activeTag ? { with_tag: activeTag } : {}),
      per_page: 12,
      page: currentPage,
      sort_by: "first_published_at:desc",
    } as any)
    .catch(() => ({ data: { stories: [] } }));

  const archiveArticles: ArchiveArticle[] = (archiveData.stories || [])
    .filter((story: any) => story.uuid !== currentUuid && story.full_slug !== baseSlug)
    .map(mapStoryToArticle);

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: blok.metaTitle || (blok as any)._name || "Knowledge Center",
    description: blok.metaDescription,
    url: `https://affordableplans.net/${(blok as any).fullSlug || ""}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: archiveArticles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `https://affordableplans.net/${article.fullSlug}`,
      })),
    },
  };

  const breadcrumbItems: BreadcrumbItem[] =
    (blok as any).breadcrumbs?.[0]?.items?.map((item: any) => ({
      label: item.label,
      url: `https://affordableplans.net/${item.link?.cached_url || ""}`,
    })) || [];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbItems);

  return (
    <>
      <article className="archivePage">
        {blok.heroSection?.length &&
          (blok.heroSection as any).map((hero: any) => (
            <StoryblokServerComponent key={hero._uid} blok={hero} breadcrumbs={blok.breadcrumbs} />
          ))}

        <div className="bg-neutrals-100 py-[64px]">
          <div className="container mx-auto max-w-7xl px-4 md:px-6">
            {/* Tag Navigation */}
            {!renderListings || activeTag ? (
              <nav aria-label="Archive categories" className="mb-[48px]">
                <ul className="flex flex-wrap justify-center gap-3" role="list">
                  <li>
                    <a
                      href={buildArchiveHref(baseSlug)}
                      aria-current={!activeTag ? "page" : undefined}
                      className={`rounded-full border px-6 py-3 transition-all ${!activeTag ? "bg-primary-600 border-primary-600 text-white" : "text-neutrals-600 border-neutrals-200 hover:border-primary-400 bg-white"}`}
                    >
                      All Blogs
                    </a>
                  </li>
                  {visibleTags.map((tag) => (
                    <li key={tag}>
                      <a
                        href={buildArchiveHref(baseSlug, tag)}
                        aria-current={tag === activeTag ? "page" : undefined}
                        className={`rounded-full border px-6 py-3 transition-all ${tag === activeTag ? "bg-primary-600 border-primary-600 text-white" : "text-neutrals-600 border-neutrals-200 hover:border-primary-400 bg-white"}`}
                      >
                        {humanize(tag)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}

            {/* Dynamic Article Listings */}
            {renderListings && !activeTag ? (
              <div className="space-y-[32px]">
                {blok.articleListing!.map((listing) => (
                  <StoryblokServerComponent key={listing._uid} blok={listing} baseSlug={baseSlug} />
                ))}
              </div>
            ) : (
              /* Standard Archive Grid */
              <section className="archiveContent">
                <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="list">
                  {archiveArticles.map((article) => (
                    <li key={article.uuid}>
                      <ArticleCard article={article} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </article>
    </>
  );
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
        className={`flex ${isHorizontal ? "w-full items-center gap-4" : "w-full flex-col gap-4"}`}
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
              {new Date(article.lastUpdated).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </time>
          )}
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
