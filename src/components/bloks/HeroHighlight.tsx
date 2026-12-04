import { proxyImage } from "@/utils/proxyImage";
import Image from "next/image";

export type HeroHighlightProps = {
  text?: string | null;
  /** Unproxied icon URL. */
  iconUrl?: string | null;
  iconAlt?: string | null;
};

export function HeroHighlightView({
  text,
  iconUrl,
  iconAlt,
  textClass,
}: HeroHighlightProps & { textClass?: string }) {
  return (
    <div className="feature flex items-center gap-1">
      {iconUrl && (
        <Image
          src={proxyImage(iconUrl)}
          alt={iconAlt || ""}
          width={24}
          height={24}
          className="h-auto max-w-[32px]"
        />
      )}
      <span className={textClass || "text-neutrals-50"}>{text}</span>
    </div>
  );
}

interface HeroHighlightBlock {
  text?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok asset
  icon?: any;
}

/** Storyblok heroHighlight. */
export default function HeroHighlight({
  blok,
  textClass,
}: {
  blok: HeroHighlightBlock;
  textClass?: string;
}) {
  return (
    <HeroHighlightView
      text={blok.text}
      iconUrl={blok.icon?.filename}
      iconAlt={blok.icon?.alt}
      textClass={textClass}
    />
  );
}
