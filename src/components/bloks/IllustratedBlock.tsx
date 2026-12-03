import { IllustratedBlockCardLayout, IllustratedBlockCardColor } from "@/types/select";
import { storyblokEditable, SbBlokData, StoryblokComponent } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { proxyImage } from "@/utils/proxyImage";

export function IllustratedBlockItem({
  blok,
  cardColorClass,
}: {
  blok: any;
  cardColorClass?: string;
}) {
  return (
    <div
      {...storyblokEditable(blok)}
      className={`illustratedCardItem rounded-2xl ${cardColorClass}`}
    >
      {blok.icon?.filename && (
        <img
          src={proxyImage(blok.icon.filename)}
          alt={blok.icon.alt || ""}
          className="h-auto w-12"
          style={{ width: "48px", height: "auto" }}
        />
      )}
      <div className="illustratedCardContent">
        {blok.title && <h5 className="paragraph-bold">{blok.title}</h5>}

        {blok.paragraph && (
          <div className="contentMain">
            <RichTextRenderer content={blok.paragraph} />
          </div>
        )}
      </div>
    </div>
  );
}

interface IllustratedBlockBlok extends SbBlokData {
  _uid: string;
  cardLayout?: IllustratedBlockCardLayout;
  cardColor?: IllustratedBlockCardColor;
  component: "illustratedCard";
  illustratedCardItem?: any[];
}

export default function IllustratedBlock({ blok }: { blok: IllustratedBlockBlok }) {
  const editable = storyblokEditable(blok);
  const cardLayout = {
    list: "flex flex-col gap-4",
    grid: "grid md:grid-cols-2 gap-4",
  };

  const cardLayoutClass = blok.cardLayout ? cardLayout[blok.cardLayout] : "";

  const cardColor = {
    light: "bg-neutrals-50",
    medium: "bg-neutrals-100",
    dark: "bg-primary-600 text-white",
  };

  const cardColorClass = blok.cardColor ? cardColor[blok.cardColor] : "";
  return (
    <div {...storyblokEditable(blok)} className="accordion">
      <div className={`illustratedCardWrapper ${cardLayoutClass}`}>
        {blok.illustratedCardItem?.map((item) => (
          <StoryblokComponent blok={item} key={item._uid} cardColorClass={cardColorClass} />
        ))}
      </div>
    </div>
  );
}
