import { StoryblokServerComponent } from "@storyblok/react/rsc";

import { listingArticleFromStory } from "@/components/bloks/ListArticle";
import { EXCLUDE_TAG_PREFIX } from "@/lib/content/listings";
import { getStoryblokApi } from "@/lib/storyblok";

import type { ArchiveBlok } from "./Archive.types";
import ArchiveView from "./ArchiveView";

/** Storyblok `archivePage`, rendered by ArchiveView (native: SitePageTemplate). */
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
  /* eslint-disable @typescript-eslint/no-explicit-any -- untyped Storyblok JSON */
  const baseSlug = (blok as any).fullSlug || "";

  const { data: tagData } = await storyblokApi.get("cdn/tags");
  const visibleTags: string[] = tagData.tags
    .filter(
      (tag: any) => tag.name && !tag.name.startsWith(EXCLUDE_TAG_PREFIX) && tag.taggings_count > 0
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

  const articles = (data.stories || [])
    .filter((story: any) => story.uuid !== currentUuid && story.full_slug !== baseSlug)
    .map(listingArticleFromStory);

  return (
    <ArchiveView
      hero={
        blok.heroSection?.length
          ? blok.heroSection.map((hero: any) => (
              <StoryblokServerComponent
                key={hero._uid}
                blok={hero}
                breadcrumbs={blok.breadcrumbs}
              />
            ))
          : undefined
      }
      baseSlug={baseSlug}
      activeTag={activeTag}
      tags={visibleTags}
      articles={articles}
    />
  );
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
