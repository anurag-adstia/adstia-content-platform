import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "../ui/RichTextRenderer";
import type { textAlign, bgColor, colType, gridCol } from "@/types/select";
import { proxyImage } from "@/utils/proxyImage";

interface sectionsBlok extends SbBlokData {
  _uid: string;
  component: "sections";
  headline?: string;
  subHeadline?: string;
  image?: any;
  paragraph?: any;
  textAlign?: textAlign;
  headlineSize?: string;
}

interface SectionWrapperBlok extends SbBlokData {
  _uid: string;
  component: "sectionsWrapper";
  type: colType;
  layout: gridCol;
  bgColor: bgColor;
  sectionWrapper?: sectionsBlok[];
  textAlign?: textAlign;
  headlineSize?: string;
}

function renderSections(
  blok: sectionsBlok,
  type: "row" | "col" = "row",
  parentTextAlign?: string,
  parentHeadlineSize?: string
) {
  const isRow = type === "row";
  const imageUrl = typeof blok.image === "string" ? blok.image : blok.image?.filename;
  const subHeadline = blok.subHeadline || (blok as any).subheadline;

  // Prioritize item-level styling, fallback to parent
  const textAlign = blok.textAlign || parentTextAlign;
  const headlineSize = blok.headlineSize || parentHeadlineSize;

  const alignClass =
    textAlign === "center"
      ? "text-center items-center"
      : textAlign === "right"
        ? "text-right items-end"
        : "text-left items-start";
  const headlineClass = headlineSize || "headingSM";

  return (
    <div
      key={blok._uid}
      {...storyblokEditable(blok)}
      className={`sectionItem flex px-[16px] md:px-[24px] ${isRow ? "gap-4" : "flex-col gap-2"} ${alignClass}`}
    >
      <div className={`content flex flex-col ${alignClass}`}>
        {blok.headline && <h4 className={`${headlineClass} mb-4`}>{blok.headline}</h4>}
        <RichTextRenderer content={subHeadline} />

        {imageUrl && (
          <img src={proxyImage(imageUrl)} alt={blok.headline || ""} className="mb-4 h-auto w-full rounded-lg" />
        )}

        <div className={`leading-relaxed ${subHeadline ? "mt-[32px]" : ""}`}>
          <RichTextRenderer content={blok.paragraph} />
        </div>
      </div>
    </div>
  );
}

export default function SectionWrapper({ blok }: { blok: SectionWrapperBlok }) {
  const sections = blok.sectionWrapper || (blok as any).sectionsWrapper || (blok as any).sections;

  return (
    <section
      {...storyblokEditable(blok)}
      className={`${blok.bgColor === "dark" ? "bg-neutrals-900 text-white" : blok.bgColor === "medium" ? "bg-neutrals-200" : ""}`}
    >
      <div className="container mx-auto max-w-7xl py-[64px]">
        <div
          className={`sectionWrapper grid gap-6 ${blok.layout === "2"
              ? "items-center md:grid-cols-2"
              : blok.layout === "3"
                ? "items-center md:grid-cols-3"
                : "grid-cols-1"
            }`}
        >
          {sections?.map((item: any) =>
            renderSections(item, blok.type, blok.textAlign, blok.headlineSize)
          )}
        </div>
      </div>
    </section>
  );
}
