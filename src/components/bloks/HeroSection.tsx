import { storyblokEditable, renderRichText } from "@storyblok/react";

import { breadcrumbsFromStory } from "@/components/ui/Breadcrumbs";
import { bylineFromStory, bylinesFromStories } from "@/components/ui/byline";
import { getStoryblokHref } from "@/utils/storyblokLink";

import { AuthorStory } from "../pages/Author.types";
import { HeroSectionBlok } from "./HeroSection.types";
import HeroSectionView from "./HeroSectionView";

/** Storyblok heroSection: maps the Storyblok data onto HeroSectionView. */
export default function HeroSection({
  blok,
  breadcrumbs,
  author,
  authors,
  editors,
  reviewers,
  lastEditorialUpdate,
  first_published_at,
  disableLastUpdated,
  productType,
}: {
  blok: HeroSectionBlok;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
  breadcrumbs?: any[];
  author?: AuthorStory;
  authors?: AuthorStory[];
  editors?: AuthorStory[];
  reviewers?: AuthorStory[];
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
  productType?: string;
}) {
  const button = blok.button?.[0];
  const showBreadcrumbs =
    blok.heroBreadcrumb && breadcrumbs && breadcrumbs[0]?.position !== "footer";

  return (
    <HeroSectionView
      hero={{
        heroType: blok.heroType,
        heroStyle: blok.heroStyle,
        ctaType: blok.ctaType,
        heading: blok.heading,
        subheading: blok.subheading,
        image: blok.image?.filename ? { url: blok.image.filename, alt: blok.image.alt } : null,
        heroHighlights: blok.heroHighlights?.map((highlight) => ({
          key: highlight._uid,
          text: highlight.text as string | undefined,
          iconUrl: (highlight.icon as { filename?: string } | undefined)?.filename,
          iconAlt: (highlight.icon as { alt?: string } | undefined)?.alt,
        })),
        heroAuthor: blok.heroAuthor,
        heroPublish: blok.heroPublish,
        heroDisclaimer: blok.heroDisclaimer,
        disclaimer: blok.disclaimer ? { html: renderRichText(blok.disclaimer) || "" } : null,
      }}
      button={
        button
          ? {
              text: button.ButtonText,
              href: getStoryblokHref(button.ButtonUrl),
              width: button.buttonWidth,
              variant: button.variant,
            }
          : null
      }
      form={blok.form?.[0]}
      breadcrumbs={showBreadcrumbs ? breadcrumbsFromStory(breadcrumbs?.[0]?.items) : null}
      bylines={bylinesFromStories(authors, editors, reviewers)}
      author={author ? bylineFromStory(author) : undefined}
      dates={{ lastEditorialUpdate, first_published_at, disableLastUpdated }}
      productType={productType}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
