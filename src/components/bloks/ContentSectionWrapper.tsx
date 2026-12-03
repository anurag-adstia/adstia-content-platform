import { StoryblokServerComponent, SbBlokData } from "@storyblok/react/rsc";
import { sectionBgColor, sectionPadding } from "@/types/select";
import ArticleLayout from "@/components/ui/ArticleLayout";
import { AuthorStory } from "@/components/pages/Author.types";

interface ContentSectionWrapperBlok extends SbBlokData {
  _uid: string;
  bgColor?: sectionBgColor;
  padding?: sectionPadding;
  component: "contentSectionWrapper";
  contentSection?: any[];
}

interface ContentSectionWrapperProps {
  blok: ContentSectionWrapperBlok;
  showLastUpdatedBelowHero?: boolean;
  resolvedAuthors?: AuthorStory[];
  resolvedEditors?: AuthorStory[];
  resolvedReviewers?: AuthorStory[];
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
  allArticles?: any[];
  story?: any;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function ContentSectionWrapper({
  blok,
  showLastUpdatedBelowHero,
  resolvedAuthors,
  resolvedEditors,
  resolvedReviewers,
  lastEditorialUpdate,
  first_published_at,
  disableLastUpdated,
  allArticles,
  story,
  productType,
  isCarrierPage,
}: ContentSectionWrapperProps) {
  return (
    <ArticleLayout
      contentSections={blok.contentSection}
      showLastUpdatedBelowHero={showLastUpdatedBelowHero}
      resolvedAuthors={resolvedAuthors}
      resolvedEditors={resolvedEditors}
      resolvedReviewers={resolvedReviewers}
      lastEditorialUpdate={lastEditorialUpdate}
      first_published_at={first_published_at}
      disableLastUpdated={disableLastUpdated}
      bgColor={blok.bgColor}
      padding={blok.padding}
      allArticles={allArticles}
      story={story}
      productType={productType}
      isCarrierPage={isCarrierPage}
    />
  );
}
