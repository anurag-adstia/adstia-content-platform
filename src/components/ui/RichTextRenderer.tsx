"use client";

import { StoryblokComponent } from "@storyblok/react";

import { render } from "storyblok-rich-text-react-renderer";
interface RichTextRendererProps {
  content: unknown;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function RichTextRenderer({ content, productType, isCarrierPage }: RichTextRendererProps) {
  if (!content) return null;

  return (
    <>
      {render(content, {
        defaultBlokResolver: (name, props) => {
          const blok = { ...props, component: name };
          return (
            <StoryblokComponent
              key={blok._uid}
              blok={blok}
              productType={productType}
              isCarrierPage={isCarrierPage}
            />
          );
        },
      })}
    </>
  );
}
