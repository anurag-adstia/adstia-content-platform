"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { AuthorStory } from "../pages/Author.types";
import { TruncatedRichText } from "@/components/ui/TruncatedRichText";

import SourcesSectionView from "./SourcesSectionView";

interface SourcesSectionBlok extends SbBlokData {
  _uid: string;
  component: "sourcesSection";
  title?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok rich text
  content?: any;
  background?: string;
  anchor?: string;
}

/** Storyblok sources. */
export default function SourcesSection({
  blok,
  author,
}: {
  blok: SourcesSectionBlok;
  author?: AuthorStory;
}) {
  return (
    <SourcesSectionView
      anchor={blok.anchor}
      title={blok.title}
      content={blok.content ? <RichTextRenderer content={blok.content} /> : undefined}
      author={
        author
          ? {
              name: author.name,
              href: author.full_slug,
              imageUrl: author.content.profileImage?.filename,
              imageAlt: author.content.profileImage?.alt,
              bio: author.content.fullBio ? (
                <TruncatedRichText content={author.content.fullBio} maxChars={205} />
              ) : undefined,
            }
          : undefined
      }
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
