import { StoryblokServerComponent } from "@storyblok/react/rsc";
import ArticleLayoutView from "@/components/ui/ArticleLayoutView";
import { bylinesFromStories } from "@/components/ui/byline";
import { tocItemsFromSections } from "@/components/ui/tocItems";
import { AuthorStory } from "@/components/pages/Author.types";
import { sectionBgColor, sectionPadding } from "@/types/select";
import { RelatedArticles } from "@/components/ui/RelatedArticles";

interface ArticleLayoutProps {
  contentSections?: any[];
  showLastUpdatedBelowHero?: boolean;
  resolvedAuthors?: AuthorStory[];
  resolvedEditors?: AuthorStory[];
  resolvedReviewers?: AuthorStory[];
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
  paragraphTextClass?: string;
  disclaimerTextClass?: string;
  bgColor?: sectionBgColor;
  padding?: sectionPadding;
  allArticles?: any[];
  story?: any;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function ArticleLayout({
  contentSections,
  showLastUpdatedBelowHero,
  resolvedAuthors,
  resolvedEditors,
  resolvedReviewers,
  lastEditorialUpdate,
  first_published_at,
  disableLastUpdated,
  paragraphTextClass = "text-neutrals-500",
  bgColor,
  padding,
  allArticles,
  story,
  productType,
  isCarrierPage,
}: ArticleLayoutProps) {
  if (!contentSections || contentSections.length === 0) return null;

  return (
    <ArticleLayoutView
      tocItems={tocItemsFromSections(contentSections)}
      postHeader={
        showLastUpdatedBelowHero
          ? {
              bylines: bylinesFromStories(resolvedAuthors, resolvedEditors, resolvedReviewers),
              dates: { lastEditorialUpdate, first_published_at, disableLastUpdated },
            }
          : null
      }
      bgColor={bgColor}
      padding={padding}
      paragraphTextClass={paragraphTextClass}
      related={
        <RelatedArticles
          current={{
            uuid: story?.content?.uuid || "",
            title: story?.content?.metaTitle || story?.content?._name || "Related Article",
            fullSlug: story?.content?.fullSlug || "",
            component: story?.content?.component || "insurancePage",
            productType: story?.content?.productType || "",
            relatedMode: story?.content?.relatedMode,
            manualRelatedArticles: story?.content?.manualRelatedArticles,
            relatedCardLayout: story?.content?.relatedCardLayout,
            lastUpdated: story?.content?.lastEditorialUpdate,
          }}
          allArticles={allArticles || []}
        />
      }
    >
      {contentSections.map((nestedBlok) => (
        <StoryblokServerComponent
          blok={nestedBlok}
          key={nestedBlok._uid}
          authors={resolvedAuthors}
          editors={resolvedEditors}
          reviewers={resolvedReviewers}
          productType={productType}
          isCarrierPage={isCarrierPage}
        />
      ))}
    </ArticleLayoutView>
  );
}
