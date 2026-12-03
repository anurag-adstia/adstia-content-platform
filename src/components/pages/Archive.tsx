import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { getStoryblokApi } from "@/lib/storyblok";
import { ArchiveBlok } from "./Archive.types";
import { generateBreadcrumbSchema, BreadcrumbItem } from "@/lib/schema.utils";
import JsonLd from "@/components/ui/JsonLd";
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
  blok: ArchiveBlok;
  searchParams?: { tag?: string; page?: string };
}) {
  const storyblokApi = getStoryblokApi();

  const activeTag = searchParams?.tag;
  const currentPage = Number(searchParams?.page || 1);
  const baseSlug = (blok as any).fullSlug || "";

  const { data: tagData } = await storyblokApi.get("cdn/tags");

  const visibleTags: string[] = tagData.tags
    .filter(
      (tag: any) => tag.name && !tag.name.startsWith(EXCLUDE_PREFIX) && tag.taggings_count > 0
    )
    .map((tag: any) => tag.name);

  const currentUuid = (blok as any).uuid || (blok as any)._uid;

  const { data }: any = await storyblokApi.get("cdn/stories", {
    version: "published",
    is_startpage: false,
    excluding_ids: currentUuid,
    "filter_query[component][in]": "insurancePage,page",
    ...(activeTag ? { with_tag: activeTag } : {}),
    per_page: 10,
    page: currentPage,
    sort_by: "first_published_at:desc",
  } as any);

  const articles: ArchiveArticle[] = (data.stories || [])
    .filter((story: any) => story.uuid !== currentUuid && story.full_slug !== baseSlug)
    .map((story: any) => ({
      uuid: story.uuid,
      fullSlug: story.full_slug,
      title: story.content.title || story.name,
      excerpt: story.content.excerpt,
      seoImage: story.content.seoImage
        ? {
          filename: story.content.seoImage.filename,
          alt: story.content.seoImage.alt || story.content.title || story.name,
        }
        : undefined,

      lastUpdated:
        story.content.lastEditorialUpdate || story.published_at || story.first_published_at,
    }));

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: blok.metaTitle || (blok as any)._name || "Archive",
    description: blok.metaDescription,
    url: `https://affordableplans.net/${(blok as any).fullSlug || ""}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: articles.map((article, index) => ({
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
        {blok.heroSection?.length && (
          <header className="heroSection">
            {blok.heroSection.map((hero: any) => (
              <StoryblokServerComponent
                key={hero._uid}
                blok={hero}
                breadcrumbs={blok.breadcrumbs}
              />
            ))}
          </header>
        )}

        <div className="bg-neutrals-100 py-[64px]">
          <div className="container mx-auto max-w-7xl px-4 md:px-6">
            <nav aria-label="Archive categories" className="mb-8">
              <ul className="flex flex-wrap justify-center gap-3" role="list">
                <li>
                  <a
                    href={buildArchiveHref(baseSlug)}
                    aria-current={!activeTag ? "page" : undefined}
                    className={`tab rounded-4xl p-4 transition-all ${!activeTag ? "bg-primary-400 text-neutrals-50" : ""}`}
                  >
                    All Blogs
                  </a>
                </li>

                {visibleTags.map((tag) => (
                  <li key={tag}>
                    <a
                      href={buildArchiveHref(baseSlug, tag)}
                      aria-current={tag === activeTag ? "page" : undefined}
                      className={`tab rounded-4xl p-4 transition-all ${tag === activeTag ? "bg-primary-400 text-neutrals-50" : ""}`}
                    >
                      {humanize(tag)}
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
                    key={article.uuid}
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
                        {article.seoImage?.filename && (
                          <img
                            src={proxyImage(article.seoImage.filename)}
                            alt={article.seoImage.alt}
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
