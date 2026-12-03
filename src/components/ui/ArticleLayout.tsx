import { StoryblokServerComponent } from "@storyblok/react/rsc";
import TableOfContents from "@/components/ui/TableOfContents";
import AuthorInfo from "@/components/ui/AuthorInfo";
import DateInfo from "@/components/ui/DateInfo";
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
  disclaimerTextClass = "text-neutrals-400",
  bgColor,
  padding,
  allArticles,
  story,
  productType,
  isCarrierPage,
}: ArticleLayoutProps) {
  if (!contentSections || contentSections.length === 0) return null;

  const bgClasses = {
    dark: "bg-primary-600 text-white", // Adding text-white for visibility on dark bg
    medium: "bg-neutrals-100",
    light: "bg-neutrals-50",
  };

  const bgColorClass = bgColor ? bgClasses[bgColor] : "";

  const paddingVariants = {
    none: "py-0",
    small: "py-[24px]",
    medium: "py-[48px]",
    large: "md:py-[64px] py-[48px]",
  };

  const paddingClass = padding ? paddingVariants[padding] : "py-[64px]";

  return (
    <div className={`insuranceContentWrapper ${bgColorClass} ${paddingClass} pb-[64px]`}>
      <div className="container mx-auto max-w-7xl">
        <div className="flex flex-col lg:flex-row">
          <div className="tocWrapper w-full px-4 md:px-6 lg:basis-[350px]">
            <TableOfContents sections={contentSections} className="lg:sticky lg:top-25" />
          </div>
          <div className="articleContentWrapper flex w-full flex-col px-4 md:px-6 lg:max-w-[800px]">
            {showLastUpdatedBelowHero && (
              <div className="postHeader mb-8 flex flex-col items-center justify-between gap-8 md:flex-row md:gap-0">
                <div className="authorsList flex flex-wrap items-center gap-2">
                  {resolvedAuthors?.map((a) => (
                    <AuthorInfo
                      key={a.uuid}
                      author={a}
                      roleLabel="Written By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                  {resolvedEditors?.map((e) => (
                    <AuthorInfo
                      key={e.uuid}
                      author={e}
                      roleLabel="Edited By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                  {resolvedReviewers?.map((r) => (
                    <AuthorInfo
                      key={r.uuid}
                      author={r}
                      roleLabel="Reviewed By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                </div>
                <DateInfo
                  lastEditorialUpdate={lastEditorialUpdate}
                  first_published_at={first_published_at}
                  disableLastUpdated={disableLastUpdated}
                  paragraphTextClass={paragraphTextClass}
                  className="border-neutral-300 pl-4"
                />
              </div>
            )}

            {/* Render Content Sections */}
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
            <div className="basis-full">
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
