import type { StoryblokLink } from "@/types/storyblok";

export function getStoryblokHref(link?: StoryblokLink): string {
  if (!link) return "#";

  switch (link.linktype) {
    case "url":
      return link.url ?? "#";

    case "story":
      return link.cached_url ? `/${link.cached_url}` : "#";

    case "email":
      return `mailto:${link.url}`;

    case "asset":
      return link.url ?? "#";

    default:
      return "#";
  }
}
