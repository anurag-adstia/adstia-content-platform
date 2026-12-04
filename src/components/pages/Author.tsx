import { listingArticleFromStory } from "@/components/bloks/ListArticle";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { EXCLUDE_TAG_PREFIX, type ListingArticle } from "@/lib/content/listings";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";

import type { AuthorBlok } from "./Author.types";
import AuthorView from "./AuthorView";

/** Storyblok `author`, rendered by AuthorView (native: AuthorTemplate). */
export default async function Author({ blok }: { blok: AuthorBlok }) {
  if (!blok) return null;

  const storyblokApi = getStoryblokApi();
  /* eslint-disable @typescript-eslint/no-explicit-any -- untyped Storyblok JSON */
  const currentUuid = (blok as any).uuid || (blok as any)._uid;

  let articles: ListingArticle[] = [];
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
      .filter(
        (story: any) =>
          !story.tag_list?.some((tag: string) => tag.toLowerCase().startsWith(EXCLUDE_TAG_PREFIX))
      )
      .map(listingArticleFromStory);
  } catch (error: any) {
    console.error("Error fetching author articles:", {
      uuid: currentUuid,
      error: error?.message || error,
      status: error?.response?.status,
    });
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  return (
    <AuthorView
      name={blok.name}
      image={
        blok.profileImage?.filename
          ? { url: blok.profileImage.filename, alt: blok.profileImage.alt }
          : null
      }
      shortBio={<RichTextRenderer content={blok.shortBio} />}
      fullBio={blok.fullBio ? <RichTextRenderer content={blok.fullBio} /> : null}
      expertise={blok.expertise ? <RichTextRenderer content={blok.expertise} /> : null}
      layout={blok.relatedArticleLayout}
      articles={articles}
    />
  );
}
