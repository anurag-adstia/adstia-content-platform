"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

interface ContentSectionBlok extends SbBlokData {
  _uid: string;
  component: "contentSection";
  headline?: string;
  content?: any;
  background?: string;
  anchor?: string;
}

interface ContentSectionProps {
  blok: ContentSectionBlok;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function ContentSection({ blok, productType, isCarrierPage }: ContentSectionProps) {
  const editable = storyblokEditable(blok);

  return (
    <section
      {...editable}
      id={blok.anchor?.trim() || undefined}
      suppressHydrationWarning
      className={`ContentSection ContentSection--${blok.background ?? "default pb-[32px]"}`}
      {...storyblokEditable(blok)}
    >
      {blok.headline && <h2 className="headingMD">{blok.headline}</h2>}

      {blok.content && (
        <div className="contentMain">
          <RichTextRenderer
            content={blok.content}
            productType={productType}
            isCarrierPage={isCarrierPage}
          />
        </div>
      )}
    </section>
  );
}
