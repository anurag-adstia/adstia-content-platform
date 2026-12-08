import type { ReactNode } from 'react';

import type { IllustratedBlockCardColor, IllustratedBlockCardLayout } from '@/types/select';
import { fixedImage } from '@/utils/responsiveImage';

export type IllustratedCardViewItem = {
  key: string;
  title?: string | null;
  /** Unproxied icon URL. */
  iconUrl?: string | null;
  iconAlt?: string | null;
  /** Rendered rich text; undefined when there is none. */
  paragraph?: ReactNode;
};

const cardLayout: Record<IllustratedBlockCardLayout, string> = {
  list: 'flex flex-col gap-4',
  grid: 'grid md:grid-cols-2 gap-4',
};

const cardColor: Record<IllustratedBlockCardColor, string> = {
  light: 'bg-neutrals-50',
  medium: 'bg-neutrals-100',
  dark: 'bg-primary-600 text-white',
};

/** One illustrated card. */
export function IllustratedCardItemView({
  item,
  cardColorClass,
  editable = {},
}: {
  item: IllustratedCardViewItem;
  cardColorClass?: string;
  editable?: Record<string, string>;
}) {
  return (
    <div {...editable} className={`illustratedCardItem rounded-2xl ${cardColorClass}`}>
      {item.iconUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- same plain <img> as before
        <img
          {...fixedImage(item.iconUrl, 48)}
          alt={item.iconAlt || ''}
          className="h-auto w-12"
          style={{ width: '48px', height: 'auto' }}
        />
      )}
      <div className="illustratedCardContent">
        {item.title && <h5 className="paragraph-bold">{item.title}</h5>}

        {item.paragraph !== undefined && <div className="contentMain">{item.paragraph}</div>}
      </div>
    </div>
  );
}

/** Illustrated cards (list or grid). Neutral props, shared by Storyblok and the CMS. */
export default function IllustratedBlockView({
  layout,
  color,
  children,
  editable = {},
}: {
  layout?: IllustratedBlockCardLayout | null;
  color?: IllustratedBlockCardColor | null;
  /** Rendered cards: call with the color class to use. */
  children: (cardColorClass: string) => ReactNode;
  editable?: Record<string, string>;
}) {
  const cardLayoutClass = layout ? cardLayout[layout] : '';
  const cardColorClass = color ? cardColor[color] : '';
  return (
    <div {...editable} className="accordion">
      <div className={`illustratedCardWrapper ${cardLayoutClass}`}>{children(cardColorClass)}</div>
    </div>
  );
}
