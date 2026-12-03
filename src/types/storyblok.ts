import { getStoryblokApi } from "@/lib/storyblok";
import type { InsuranceBlok } from "@/components/pages/Insurance.types";

export interface StoryblokLink {
  id?: string;
  url?: string;
  linktype?: "story" | "url" | "email" | "asset";
  cached_url?: string;
  fieldtype?: "multilink";
}
export async function getInsurancePage(slug: string) {
  const storyblokApi = getStoryblokApi();
  const { data } = await storyblokApi.get(`cdn/stories/${slug}`, {
    version: "published",
    resolve_relations: "", // NOT required for single references
  });

  return data.story.content as InsuranceBlok;
}
