import type { AuthorStory } from "@/components/pages/Author.types";

/**
 * A person shown in a byline ("Written By", "Edited By", "Reviewed By"). Neutral shape, so the
 * same view renders Storyblok stories and Payload author documents.
 */
export type Byline = {
  key: string;
  name: string;
  /** Path of the author page, e.g. /author/jane-doe. */
  href: string;
  /** Unproxied image URL; the view proxies it. */
  imageUrl?: string | null;
  imageAlt?: string | null;
};

/** The bylines of an article, by role. */
export type Bylines = {
  authors: Byline[];
  editors: Byline[];
  reviewers: Byline[];
};

/** Storyblok author story → byline. */
export const bylineFromStory = (author: AuthorStory): Byline => ({
  key: author.uuid,
  name: author.name,
  href: `/${author.full_slug}`,
  imageUrl: author.content.profileImage?.filename,
  imageAlt: author.content.profileImage?.alt,
});

export const bylinesFromStories = (
  authors: AuthorStory[] = [],
  editors: AuthorStory[] = [],
  reviewers: AuthorStory[] = []
): Bylines => ({
  authors: authors.map(bylineFromStory),
  editors: editors.map(bylineFromStory),
  reviewers: reviewers.map(bylineFromStory),
});
