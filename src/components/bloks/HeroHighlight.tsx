import { proxyImage } from "@/utils/proxyImage";
import Image from "next/image";

interface HeroHighlightBlock {
  text?: string;
  icon?: any;
}

export default function HeroHighlight({
  blok,
  textClass,
}: {
  blok: HeroHighlightBlock;
  textClass?: string;
}) {
  return (
    <div className="feature flex items-center gap-1">
      {blok.icon?.filename && (
        <Image
          src={proxyImage(blok.icon.filename)}
          alt={blok.icon.alt || ""}
          width={24}
          height={24}
          className="h-auto max-w-[32px]"
        />
      )}
      <span className={textClass || "text-neutrals-50"}>{blok.text}</span>
    </div>
  );
}
