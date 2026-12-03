import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "../ui/RichTextRenderer";
import { cardsStyle, bgColor, textAlign, gridCol } from "@/types/select";
import Image from "next/image";
import { proxyImage } from "@/utils/proxyImage";

interface CardBlok extends SbBlokData {
  _uid: string;
  component: "card";
  icon?: {
    filename: string;
    alt?: string;
  };
  highlight: string;
  title: string;
  paragraph?: any;
}

interface CardsWrapperBlok extends SbBlokData {
  _uid: string;
  component: "cardsWrapper";
  cardsStyle?: cardsStyle;
  bgColor?: bgColor;
  cards?: CardBlok[];
  cardGrid?: gridCol;
  textAlign?: textAlign;
}

interface CardItemProps {
  blok: CardBlok;
  cardsStyle?: cardsStyle;
  bgColor?: bgColor;
  textAlign?: textAlign;
}

export function CardItem({
  blok,
  cardsStyle = "solid",
  bgColor = "light",
  textAlign = "left",
}: CardItemProps) {
  const isDark = bgColor === "dark";
  const isMedium = bgColor === "medium";

  let styleClasses = "";
  let colorClasses = "";
  let iconBgClasses = "";
  let titleClasses = "";
  let paragraphClasses = "";
  let textAlignClasses = "";

  if (cardsStyle === "solid") {
    styleClasses = "shadow-sm hover:shadow-2xl hover:translate-y-[-8px]";
    if (isDark) {
      colorClasses = "bg-primary-600 text-white border-transparent";
      iconBgClasses = "bg-white/10 backdrop-blur-md";
      titleClasses = "text-white";
      paragraphClasses = "text-white/80";
    } else if (isMedium) {
      colorClasses = "bg-neutrals-100 text-neutrals-900 border-transparent";
      iconBgClasses = "bg-neutrals-200/50";
      titleClasses = "text-neutrals-900";
      paragraphClasses = "text-neutrals-600";
    } else {
      colorClasses = "bg-white text-neutrals-900 border border-neutrals-100";
      iconBgClasses = "bg-primary-50 shadow-sm";
      titleClasses = "text-neutrals-900";
      paragraphClasses = "text-neutrals-600";
    }
  } else {
    // Bordered style
    styleClasses = "border hover:shadow-xl hover:translate-y-[-8px]";
    if (isDark) {
      colorClasses = "border-white/20 text-white bg-white/5 backdrop-blur-sm";
      iconBgClasses = "bg-white/10";
      titleClasses = "text-white";
      paragraphClasses = "text-white/80";
    } else if (isMedium) {
      colorClasses = "border-neutrals-300 text-neutrals-900 bg-transparent";
      iconBgClasses = "bg-neutrals-200/50";
      titleClasses = "text-neutrals-900";
      paragraphClasses = "text-neutrals-600";
    } else {
      colorClasses = "border-neutrals-200 text-neutrals-900 bg-white";
      iconBgClasses = "bg-primary-50 shadow-sm";
      titleClasses = "text-neutrals-900";
      paragraphClasses = "text-neutrals-600";
    }
  }

  let flexAlignClass = "items-start";
  if (textAlign === "center") {
    textAlignClasses = "text-center";
    flexAlignClass = "items-center";
  } else if (textAlign === "right") {
    textAlignClasses = "text-right";
    flexAlignClass = "items-end";
  } else {
    textAlignClasses = "text-left";
    flexAlignClass = "items-start";
  }

  return (
    <div
      {...storyblokEditable(blok)}
      className={`flex flex-col justify-center gap-4 rounded-3xl p-6 transition-all duration-300 ${flexAlignClass} ${styleClasses} ${colorClasses}`}
    >
      {/* Icon */}
      {blok.icon?.filename && (
        <div className={`rounded-2xl p-4 ${iconBgClasses} mb-2`}>
          <Image
            src={proxyImage(blok.icon.filename)}
            alt={blok.icon.alt || ""}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
          />
        </div>
      )}

      {/* Content */}
      <div className={`flex w-full flex-col gap-3 ${textAlignClasses}`}>
        <h3 className={`headingSM leading-tight font-bold ${titleClasses}`}>
          {blok.highlight && (
            <>
              <span className="text-primary-400">{blok.highlight}</span>
              <br />
            </>
          )}
          {blok.title}
        </h3>

        {blok.paragraph && (
          <div
            className={`rich-text-container text-[15px] leading-relaxed ${textAlignClasses} ${paragraphClasses}`}
          >
            <RichTextRenderer content={blok.paragraph} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function CardsWrapper({ blok }: { blok: CardsWrapperBlok }) {
  const gridCols = {
    "1": "grid-cols-1",
    "2": "md:grid-cols-2",
    "3": "md:grid-cols-3",
    "4": "md:grid-cols-2 lg:grid-cols-4",
  };

  const gridClass =
    gridCols[blok.cardGrid as keyof typeof gridCols] || "md:grid-cols-2 lg:grid-cols-4";
  const cards = blok.cards || [];

  return (
    <div {...storyblokEditable(blok)} className={`grid gap-6 rounded-[14px] ${gridClass}`}>
      {cards.map((item) => (
        <CardItem
          key={item._uid}
          blok={item}
          cardsStyle={blok.cardsStyle}
          bgColor={blok.bgColor}
          textAlign={blok.textAlign}
        />
      ))}
    </div>
  );
}
