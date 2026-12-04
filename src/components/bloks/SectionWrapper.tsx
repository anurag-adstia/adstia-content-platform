import { storyblokEditable, type SbBlokData, type SbBlokKeyDataTypes } from "@storyblok/react";

import type { bgColor, colType, gridCol, textAlign } from "@/types/select";

import RichTextRenderer from "../ui/RichTextRenderer";
import SectionWrapperView from "./SectionWrapperView";

interface SectionsBlok extends SbBlokData {
  _uid: string;
  component: "sections";
  headline?: string;
  subHeadline?: SbBlokKeyDataTypes;
  subheadline?: SbBlokKeyDataTypes;
  image?: string | { filename?: string };
  paragraph?: SbBlokKeyDataTypes;
  textAlign?: textAlign;
  headlineSize?: string;
}

interface SectionWrapperBlok extends SbBlokData {
  _uid: string;
  component: "sectionsWrapper";
  type: colType;
  layout: gridCol;
  bgColor: bgColor;
  sectionWrapper?: SectionsBlok[];
  sectionsWrapper?: SectionsBlok[];
  sections?: SectionsBlok[];
  textAlign?: textAlign;
  headlineSize?: string;
}

/** Storyblok sectionsWrapper: maps the Storyblok data onto SectionWrapperView. */
export default function SectionWrapper({ blok }: { blok: SectionWrapperBlok }) {
  const sections = blok.sectionWrapper || blok.sectionsWrapper || blok.sections || [];

  return (
    <SectionWrapperView
      type={blok.type}
      layout={blok.layout}
      bgColor={blok.bgColor}
      textAlign={blok.textAlign}
      headlineSize={blok.headlineSize}
      editable={storyblokEditable(blok) as Record<string, string>}
      items={sections.map((item) => {
        const subheadline = item.subHeadline || item.subheadline;
        return {
          key: item._uid,
          headline: item.headline,
          headlineSize: item.headlineSize,
          textAlign: item.textAlign,
          subheadline: subheadline ? <RichTextRenderer content={subheadline} /> : undefined,
          paragraph: <RichTextRenderer content={item.paragraph} />,
          imageUrl: typeof item.image === "string" ? item.image : item.image?.filename,
          editable: storyblokEditable(item) as Record<string, string>,
        };
      })}
    />
  );
}
