import { IllustratedBlockCardLayout, IllustratedBlockCardColor } from "@/types/select";
import { storyblokEditable, SbBlokData, StoryblokComponent } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import IllustratedBlockView, { IllustratedCardItemView } from "./IllustratedBlockView";

/** Storyblok illustratedCardItem. */
export function IllustratedBlockItem({
  blok,
  cardColorClass,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
  blok: any;
  cardColorClass?: string;
}) {
  return (
    <IllustratedCardItemView
      item={{
        key: blok._uid,
        title: blok.title,
        iconUrl: blok.icon?.filename,
        iconAlt: blok.icon?.alt,
        paragraph: blok.paragraph ? <RichTextRenderer content={blok.paragraph} /> : undefined,
      }}
      cardColorClass={cardColorClass}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}

interface IllustratedBlockBlok extends SbBlokData {
  _uid: string;
  cardLayout?: IllustratedBlockCardLayout;
  cardColor?: IllustratedBlockCardColor;
  component: "illustratedCard";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
  illustratedCardItem?: any[];
}

/** Storyblok illustratedCard. */
export default function IllustratedBlock({ blok }: { blok: IllustratedBlockBlok }) {
  return (
    <IllustratedBlockView
      layout={blok.cardLayout}
      color={blok.cardColor}
      editable={storyblokEditable(blok) as Record<string, string>}
    >
      {(cardColorClass) =>
        blok.illustratedCardItem?.map((item) => (
          <StoryblokComponent blok={item} key={item._uid} cardColorClass={cardColorClass} />
        ))
      }
    </IllustratedBlockView>
  );
}
