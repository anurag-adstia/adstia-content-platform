import { storyblokEditable } from "@storyblok/react";

import type { ListArticleBlok } from "@/components/pages/Knowledge.types";
import type { ListingArticle } from "@/lib/content/listings";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";

import ListArticleView from "./ListArticleView";

interface ListArticleProps {
  blok: ListArticleBlok;
  baseSlug?: string;
}

/** Storyblok `listarticle`: the tag's 12 newest stories, rendered by ListArticleView. */
export default async function ListArticle({ blok, baseSlug = "knowledge" }: ListArticleProps) {
  const storyblokApi = getStoryblokApi();

  let articles: ListingArticle[] = [];
  try {
    const { data } = await storyblokApi.get("cdn/stories", {
      version: STORYBLOK_VERSION,
      with_tag: blok.tag,
      per_page: 12,
      sort_by: "first_published_at:desc",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok client typing
    } as any);
    articles = (data.stories || []).map(listingArticleFromStory);
  } catch (error) {
    console.error(`Error fetching articles for tag "${blok.tag}" in ListArticle:`, error);
  }

  return (
    <ListArticleView
      title={blok.title}
      tag={blok.tag}
      layout={blok.layout}
      baseSlug={baseSlug}
      articles={articles}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}

/** A Storyblok story as a listing card (title, image, excerpt and the card's date). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
export function listingArticleFromStory(story: any): ListingArticle {
  const title = story.content.title || story.name;
  return {
    key: story.uuid,
    fullSlug: story.full_slug,
    title,
    excerpt: story.content.excerpt,
    imageUrl: story.content.seoImage?.filename || null,
    imageAlt: story.content.seoImage?.alt || title,
    lastUpdated:
      story.content.lastEditorialUpdate || story.published_at || story.first_published_at,
  };
}
