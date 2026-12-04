import { storyblokEditable, SbBlokData } from "@storyblok/react";
import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { sectionBgColor, sectionPadding } from "@/types/select";
import { RelatedArticles } from "@/components/ui/RelatedArticles";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import PageSectionView from "./PageSectionView";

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

  return (
    <PageSectionView
      anchor={blok.anchor}
      bgColor={blok.bgColor}
      padding={blok.padding}
      title={blok.title}
      paragraph={blok.paragraph ? <RichTextRenderer content={blok.paragraph} /> : undefined}
      editable={editable as Record<string, string>}
    >
      {blok.innerSection
        ? (() => {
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
                            story?.content?.metaTitle || story?.content?._name || "Related Article",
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
          })()
        : undefined}
    </PageSectionView>
  );
}
