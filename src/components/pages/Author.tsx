import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import { AuthorBlok } from "./Author.types";
import {
  generateBreadcrumbSchema,
  BreadcrumbItem,
  extractTextFromRichText,
  formatDateEST,
} from "@/lib/schema.utils";
import JsonLd from "@/components/ui/JsonLd";
import Image from "next/image";
import { ArrowTopRight } from "@/icons";
import { proxyImage } from "@/utils/proxyImage";

interface AuthorArticle {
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



export default async function Author({ blok }: { blok: AuthorBlok }) {
  if (!blok) return null;

  const storyblokApi = getStoryblokApi();
  const currentUuid = (blok as any).uuid || (blok as any)._uid;

  let articles: AuthorArticle[] = [];
  try {
    const { data }: any = await storyblokApi.get("cdn/stories", {
      version: STORYBLOK_VERSION,
      is_startpage: false,
      "filter_query[author][in]": currentUuid,
      "filter_query[component][in]": "insurancePage,page",
      per_page: 6,
      sort_by: "first_published_at:desc",
    } as any);

    articles = (data.stories || [])
      .filter((story: any) => {
        const hasExcludedTag = story.tag_list?.some((tag: string) =>
          tag.toLowerCase().startsWith("exclude")
        );
        return !hasExcludedTag;
      })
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
  } catch (error: any) {
    console.error("Error fetching author articles:", {
      uuid: currentUuid,
      error: error?.message || error,
      status: error?.response?.status,
    });
  }

  const authorSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: blok.name || (blok as any)._name,
    description: extractTextFromRichText(blok.shortBio),
    image: proxyImage(blok.profileImage?.filename),
    jobTitle: "Expert Writer",
    worksFor: {
      "@id": "https://affordableplans.net/#organization",
    },
    url: `https://affordableplans.net/author/${(blok as any).fullSlug || ""}`,
  };

  const breadcrumbItems: BreadcrumbItem[] =
    (blok as any).breadcrumbs?.[0]?.items?.map((item: any) => ({
      label: item.label,
      url: `https://affordableplans.net/${item.link?.cached_url || ""}`,
    })) || [];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbItems);

  return (
    <>
      <div className="author-info">
        <header className="authorheader bg-primary-50 pt-[134px] pb-[64px]">
          <div className="container mx-auto max-w-4xl px-4 md:px-6">
            <div className="flex items-center gap-[32px]">
              <div className="authorImage">
                {blok.profileImage?.filename && (
                  <div className="relative min-h-[128px] min-w-[128px]">
                    <Image
                      src={proxyImage(blok.profileImage.filename)}
                      alt={blok.profileImage.alt || blok.name || "Author"}
                      width={128}
                      height={128}
                      priority
                      className="mb-4 rounded-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="authorInfo">
                <h1 className="headingMD mb-6 capitalize">
                  {blok.name || "Author"}
                </h1>
                <div className="authorShortBio">
                  <RichTextRenderer content={blok.shortBio} />
                </div>
              </div>
            </div>
          </div>
        </header>
      </div>
      <div className="mainBlock">
        <div className="container mx-auto flex max-w-7xl flex-col gap-8 px-4 py-[64px] md:px-6">
          {blok.fullBio && (
            <section className="authorBio prose max-w-none">
              <h3 className="headingSM">More About {blok.name}</h3>
              <RichTextRenderer content={blok.fullBio} />
            </section>
          )}
          {blok.expertise && (
            <section className="authorBio prose max-w-none">
              <h3 className="headingSM">Expertise</h3>
              <RichTextRenderer content={blok.expertise} />
            </section>
          )}
          {articles.length > 0 && (
            <section className="authorLatestPosts py-[32px">
              <div className="mb-8">
                <h2 className="headingMD font-bold capitalize">
                  {blok.name}&apos;s latest posts
                </h2>
              </div>

              {blok.relatedArticleLayout === "list" ? (
                <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3" role="list">
                  {articles.map((article) => (
                    <li key={article.uuid}>
                      <a
                        href={`/${article.fullSlug}`}
                        className="group bg-neutrals-100 border-neutrals-100 hover:border-primary-100 relative flex h-full cursor-pointer items-center gap-4 rounded-[20px] border p-4 transition-all duration-300 hover:shadow-lg"
                      >
                        <div className="border-neutrals-50 relative h-[70px] w-[100px] shrink-0 overflow-hidden rounded-[12px] border">
                          {article.seoImage?.filename ? (
                            <Image
                              src={proxyImage(article.seoImage.filename)}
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
                            {(() => {
                              const formatted = formatDateEST(article.lastUpdated);
                              return formatted ? (
                                <time
                                  data-date-type="last-updated"
                                  dateTime={article.lastUpdated}
                                  className="text-muted text-xs"
                                >
                                  {formatted}
                                </time>
                              ) : null;
                            })()}
                          </div>
                        </div>
                        <div className="absolute top-1/2 right-4 -translate-y-1/2">
                          <ArrowTopRight width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-neutrals-400 group-hover:text-primary-600 transition-colors" />
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="list">
                  {articles.map((article) => (
                    <li key={article.uuid} className="flex">
                      <article className="bg-neutrals-50 border-neutrals-200 flex h-full flex-col rounded-3xl border p-4 transition-shadow hover:shadow-lg">
                        <a
                          href={`/${article.fullSlug}`}
                          className="flex h-full flex-col space-y-4"
                        >
                          {article.seoImage?.filename && (
                            <div className="relative aspect-video w-full overflow-hidden rounded-[20px]">
                              <Image
                                src={proxyImage(article.seoImage.filename)}
                                alt={article.seoImage.alt || ""}
                                fill
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                              />
                            </div>
                          )}
                          <div className="flex grow flex-col space-y-2">
                            <h4 className="headingSM line-clamp-2">{article.title}</h4>

                            {(() => {
                              const formatted = formatDateEST(article.lastUpdated);
                              return formatted ? (
                                <time
                                  data-date-type="last-updated"
                                  dateTime={article.lastUpdated}
                                  className="text-muted text-xs"
                                >
                                  {formatted}
                                </time>
                              ) : null;
                            })()}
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
