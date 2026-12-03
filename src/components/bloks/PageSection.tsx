import { storyblokEditable, SbBlokData } from "@storyblok/react";
import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { sectionBgColor, sectionPadding } from "@/types/select";
import { RelatedArticles } from "@/components/ui/RelatedArticles";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

interface PageSectionBlok extends SbBlokData {
  bgColor?: sectionBgColor;
  padding?: sectionPadding;
  title?: string;
  paragraph?: any;
  anchor?: string;
  component: "innerSection";
  innerSection?: any[];
}

export default function PageSection({
  blok,
  allArticles,
  story,
  productType,
  isCarrierPage,
}: {
  blok: PageSectionBlok;
  allArticles?: any[];
  story?: any;
  productType?: string;
  isCarrierPage?: boolean;
}) {
  const editable = storyblokEditable(blok);

  const bgClasses = {
    dark: "bg-primary-600 text-white", // Adding text-white for visibility on dark bg
    medium: "bg-neutrals-100",
    light: "bg-neutrals-50",
  };

  const bgColorClass = blok.bgColor ? bgClasses[blok.bgColor] : "";

  const paddingVariants = {
    none: "py-0",
    small: "py-[24px]",
    medium: "py-[48px]",
    large: "md:py-[64px] py-[48px]",
  };

  const paddingClass = blok.padding ? paddingVariants[blok.padding] : "py-[48px]";

  return (
    <section
      {...editable}
      id={blok.anchor?.trim() || undefined}
      className={`PageSection ${bgColorClass} ${paddingClass}`}
    >
      <div className="container mx-auto max-w-7xl px-4 md:px-6">
        {(blok.title || blok.paragraph) && (
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-[32px]">
            {blok.title && <h2 className="headingXL text-neutrals-500 font-bold">{blok.title}</h2>}

            {blok.paragraph && (
              <div className="w-full">
                <div className="paragraph rich-text-container pageSection text-center">
                  <RichTextRenderer content={blok.paragraph} />
                </div>
              </div>
            )}
          </div>
        )}
        {blok.innerSection && (
          <div className="flex flex-col flex-wrap overflow-hidden">
            {(() => {
              const sidebar = blok.innerSection.find((b: any) => b.component === "innerSection");
              const contentBlocks = blok.innerSection.filter(
                (b: any) => b.component !== "innerSection"
              );

              if (sidebar) {
                return (
                  <>
                    {/* Sidebar Left */}
                    <StoryblokServerComponent
                      blok={{ ...sidebar, contentSections: contentBlocks }}
                      allArticles={allArticles}
                      story={story}
                      productType={productType}
                      isCarrierPage={isCarrierPage}
                    />

                    {/* Content Right */}
                    <div className="articleContentWrapper flex-1 px-4">
                      {contentBlocks.map((nestedBlok: any) => (
                        <StoryblokServerComponent
                          blok={nestedBlok}
                          key={nestedBlok._uid}
                          allArticles={allArticles}
                          story={story}
                          productType={productType}
                          isCarrierPage={isCarrierPage}
                        />
                      ))}
                      <div className="basis-full">
                        <RelatedArticles
                          current={{
                            uuid: story?.content?.uuid || "",
                            title:
                              story?.content?.metaTitle ||
                              story?.content?._name ||
                              "Related Article",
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
                  </>
                );
              }

              return blok.innerSection.map((nestedBlok: any) => (
                <div key={nestedBlok._uid} className="flex-1">
                  <StoryblokServerComponent
                    blok={nestedBlok}
                    key={nestedBlok._uid}
                    allArticles={allArticles}
                    story={story}
                    productType={productType}
                    isCarrierPage={isCarrierPage}
                  />
                </div>
              ));
            })()}
          </div>
        )}
      </div>
    </section>
  );
}
