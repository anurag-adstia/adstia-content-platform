import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "../ui/RichTextRenderer";
import { cardsStyle, bgColor, textAlign, gridCol } from "@/types/select";

import CardsWrapperView, { CardItemView, type CardViewData } from "./CardsWrapperView";

interface CardBlok extends SbBlokData {
  _uid: string;
  component: "card";
  icon?: {
    filename: string;
    alt?: string;
  };
  highlight: string;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok rich text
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

const cardFromStory = (blok: CardBlok): CardViewData => ({
  key: blok._uid,
  iconUrl: blok.icon?.filename,
  iconAlt: blok.icon?.alt,
  highlight: blok.highlight,
  title: blok.title,
  paragraph: blok.paragraph ? <RichTextRenderer content={blok.paragraph} /> : undefined,
  editable: storyblokEditable(blok) as Record<string, string>,
});

/** Storyblok card (registered in lib/storyblok as `card`). */
export function CardItem({
  blok,
  cardsStyle,
  bgColor,
  textAlign,
}: {
  blok: CardBlok;
  cardsStyle?: cardsStyle;
  bgColor?: bgColor;
  textAlign?: textAlign;
}) {
  return (
    <CardItemView
      card={cardFromStory(blok)}
      cardsStyle={cardsStyle}
      bgColor={bgColor}
      textAlign={textAlign}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}

/** Storyblok cardsWrapper. */
export default function CardsWrapper({ blok }: { blok: CardsWrapperBlok }) {
  return (
    <CardsWrapperView
      cardGrid={blok.cardGrid}
      cardsStyle={blok.cardsStyle}
      bgColor={blok.bgColor}
      textAlign={blok.textAlign}
      cards={(blok.cards || []).map(cardFromStory)}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
