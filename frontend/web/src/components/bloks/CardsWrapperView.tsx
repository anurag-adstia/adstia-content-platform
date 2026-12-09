import type { ReactNode } from 'react';
import Image from 'next/image';

import type { cardsStyle, bgColor, textAlign, gridCol } from '@/types/select';
import { proxyImage } from '@/utils/proxyImage';

import { keepsOldLayout, listLayout, type ListAlign, type ListGap } from './listLayout';

export type CardViewData = {
  key: string;
  /** Unproxied icon URL. */
  iconUrl?: string | null;
  iconAlt?: string | null;
  highlight?: string | null;
  title?: string | null;
  /** Rendered rich text; undefined when there is none. */
  paragraph?: ReactNode;
  /** Storyblok visual-editor attributes of the card. */
  editable?: Record<string, string>;
};

interface CardItemViewProps {
  card: CardViewData;
  cardsStyle?: cardsStyle;
  bgColor?: bgColor;
  textAlign?: textAlign;
  editable?: Record<string, string>;
}

/** One card. Neutral props, shared by Storyblok and the CMS. */
export function CardItemView({
  card,
  cardsStyle = 'solid',
  bgColor = 'light',
  textAlign = 'left',
  editable = {},
}: CardItemViewProps) {
  const isDark = bgColor === 'dark';
  const isMedium = bgColor === 'medium';

  let styleClasses = '';
  let colorClasses = '';
  let iconBgClasses = '';
  let titleClasses = '';
  let paragraphClasses = '';
  let textAlignClasses = '';

  if (cardsStyle === 'solid') {
    styleClasses = 'shadow-sm hover:shadow-2xl hover:translate-y-[-8px]';
    if (isDark) {
      colorClasses = 'bg-primary-600 text-white border-transparent';
      iconBgClasses = 'bg-white/10 backdrop-blur-md';
      titleClasses = 'text-white';
      paragraphClasses = 'text-white/80';
    } else if (isMedium) {
      colorClasses = 'bg-neutrals-100 text-neutrals-900 border-transparent';
      iconBgClasses = 'bg-neutrals-200/50';
      titleClasses = 'text-neutrals-900';
      paragraphClasses = 'text-neutrals-600';
    } else {
      colorClasses = 'bg-white text-neutrals-900 border border-neutrals-100';
      iconBgClasses = 'bg-primary-50 shadow-sm';
      titleClasses = 'text-neutrals-900';
      paragraphClasses = 'text-neutrals-600';
    }
  } else {
    // Bordered style
    styleClasses = 'border hover:shadow-xl hover:translate-y-[-8px]';
    if (isDark) {
      colorClasses = 'border-white/20 text-white bg-white/5 backdrop-blur-sm';
      iconBgClasses = 'bg-white/10';
      titleClasses = 'text-white';
      paragraphClasses = 'text-white/80';
    } else if (isMedium) {
      colorClasses = 'border-neutrals-300 text-neutrals-900 bg-transparent';
      iconBgClasses = 'bg-neutrals-200/50';
      titleClasses = 'text-neutrals-900';
      paragraphClasses = 'text-neutrals-600';
    } else {
      colorClasses = 'border-neutrals-200 text-neutrals-900 bg-white';
      iconBgClasses = 'bg-primary-50 shadow-sm';
      titleClasses = 'text-neutrals-900';
      paragraphClasses = 'text-neutrals-600';
    }
  }

  let flexAlignClass = 'items-start';
  if (textAlign === 'center') {
    textAlignClasses = 'text-center';
    flexAlignClass = 'items-center';
  } else if (textAlign === 'right') {
    textAlignClasses = 'text-right';
    flexAlignClass = 'items-end';
  } else {
    textAlignClasses = 'text-left';
    flexAlignClass = 'items-start';
  }

  return (
    <div
      {...editable}
      className={`flex flex-col justify-center gap-4 rounded-3xl p-6 transition-all duration-300 ${flexAlignClass} ${styleClasses} ${colorClasses}`}
    >
      {/* Icon */}
      {card.iconUrl && (
        <div className={`rounded-2xl p-4 ${iconBgClasses} mb-2`}>
          <Image
            src={proxyImage(card.iconUrl)}
            alt={card.iconAlt || ''}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
          />
        </div>
      )}

      {/* Content */}
      <div className={`flex w-full flex-col gap-3 ${textAlignClasses}`}>
        <h3 className={`headingSM leading-tight font-bold ${titleClasses}`}>
          {card.highlight && (
            <>
              <span className="text-primary-400">{card.highlight}</span>
              <br />
            </>
          )}
          {card.title}
        </h3>

        {card.paragraph !== undefined && (
          <div
            className={`rich-text-container text-[15px] leading-relaxed ${textAlignClasses} ${paragraphClasses}`}
          >
            {card.paragraph}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Grid of cards. Neutral props, shared by Storyblok and the CMS. With a gap, an alignment or
 * Auto set (studio-admin.md §25), the shared list layout.
 */
export default function CardsWrapperView({
  cardGrid,
  gap,
  itemsAlign,
  cardsStyle,
  bgColor,
  textAlign,
  cards,
  editable = {},
}: {
  cardGrid?: gridCol | 'auto' | null;
  gap?: ListGap | null;
  itemsAlign?: ListAlign | null;
  cardsStyle?: cardsStyle | null;
  bgColor?: bgColor | null;
  textAlign?: textAlign | null;
  cards: CardViewData[];
  editable?: Record<string, string>;
}) {
  const gridCols = {
    '1': 'grid-cols-1',
    '2': 'md:grid-cols-2',
    '3': 'md:grid-cols-3',
    '4': 'md:grid-cols-2 lg:grid-cols-4',
  };

  const gridClass = gridCols[cardGrid as keyof typeof gridCols] || 'md:grid-cols-2 lg:grid-cols-4';
  const item = (card: CardViewData) => (
    <CardItemView
      key={card.key}
      card={card}
      editable={card.editable}
      cardsStyle={cardsStyle ?? undefined}
      bgColor={bgColor ?? undefined}
      textAlign={textAlign ?? undefined}
    />
  );

  const layout = { columns: cardGrid, gap, align: itemsAlign };
  if (!keepsOldLayout(layout, [null, '1', '2', '3', '4'])) {
    const row = listLayout(layout, '4');
    return (
      <div {...editable} className={`rounded-[14px] ${row.container}`} style={row.style}>
        {cards.map((card) => (
          <div key={card.key} className={row.item}>
            {item(card)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div {...editable} className={`grid gap-6 rounded-[14px] ${gridClass}`}>
      {cards.map(item)}
    </div>
  );
}
