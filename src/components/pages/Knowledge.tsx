import { StoryblokServerComponent } from "@storyblok/react/rsc";

import { listingArticleFromStory } from "@/components/bloks/ListArticle";
import { EXCLUDE_TAG_PREFIX } from "@/lib/content/listings";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";

import type { KnowledgeBlok } from "./Knowledge.types";
import KnowledgeView from "./KnowledgeView";

/** Storyblok `knowledgePage`, rendered by KnowledgeView (native: SitePageTemplate). */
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
  /* eslint-disable @typescript-eslint/no-explicit-any -- untyped Storyblok JSON */
  const baseSlug = (blok as any).fullSlug || "";
  const currentUuid = (blok as any).uuid || (blok as any)._uid;

  const { data: tagData } = await storyblokApi.get("cdn/tags");
  const visibleTags: string[] = tagData.tags
    .filter(
      (tag: any) => tag.name && !tag.name.startsWith(EXCLUDE_TAG_PREFIX) && tag.taggings_count > 0
    )
    .map((tag: any) => tag.name);

  const { data: archiveData }: any = await storyblokApi
    .get("cdn/stories", {
      version: STORYBLOK_VERSION,
      ...(activeTag ? { with_tag: activeTag } : {}),
      per_page: 12,
      page: currentPage,
      sort_by: "first_published_at:desc",
    } as any)
    .catch(() => ({ data: { stories: [] } }));

  const gridArticles = (archiveData.stories || [])
    .filter((story: any) => story.uuid !== currentUuid && story.full_slug !== baseSlug)
    .map(listingArticleFromStory);

  return (
    <KnowledgeView
      hero={blok.heroSection?.map((hero: any) => (
        <StoryblokServerComponent key={hero._uid} blok={hero} breadcrumbs={blok.breadcrumbs} />
      ))}
      baseSlug={baseSlug}
      activeTag={activeTag}
      tags={visibleTags}
      listings={(blok.articleListing ?? []).map((listing) => (
        <StoryblokServerComponent key={listing._uid} blok={listing} baseSlug={baseSlug} />
      ))}
      gridArticles={gridArticles}
    />
  );
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
