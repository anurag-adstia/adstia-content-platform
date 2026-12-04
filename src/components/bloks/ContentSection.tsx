"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import ContentSectionView from "./ContentSectionView";

interface ContentSectionBlok extends SbBlokData {
  _uid: string;
  component: "contentSection";
  headline?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok rich text
  content?: any;
  background?: string;
  anchor?: string;
}

interface ContentSectionProps {
  blok: ContentSectionBlok;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok contentSection. */
export default function ContentSection({ blok, productType, isCarrierPage }: ContentSectionProps) {
  return (
    <ContentSectionView
      anchor={blok.anchor}
      background={blok.background}
      headline={blok.headline}
      content={
        blok.content ? (
          <RichTextRenderer
            content={blok.content}
            productType={productType}
            isCarrierPage={isCarrierPage}
          />
        ) : undefined
      }
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
