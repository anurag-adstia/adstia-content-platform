import { Suspense, type ReactNode } from 'react';

import { keepsOldLayout, listLayout, type ListAlign, type ListGap } from './listLayout';

/** One card in a carrier card list; `key` must be unique in the list. */
export type CarrierCardSlot = { key: string; node: ReactNode };

/** Shown while a card waits for the carrier API. */
export const CARRIER_CARD_FALLBACK = (
  <div className="bg-neutrals-50 border-neutrals-100 h-64 animate-pulse rounded-4xl border p-4" />
);

/**
 * Auto: a wrapping row. Each card gets an item of at least 18rem that grows to share the row, so
 * as many fit as the space allows (one per row on phones) and the rest wrap. Small cards cap
 * their own width and centre themselves in their item, so a lone card in the last row does not
 * stretch; wide cards (detailed, comparison) use what they get. The item is our own element:
 * a card's root may sit inside a `display: contents` studio marker, which takes no flex sizing.
 */
const AUTO_ROW = 'mb-4 flex flex-wrap gap-6';
const AUTO_ITEM = 'min-w-0 flex-[1_1_18rem]';

/**
 * Fixed columns: one on phones, then up to the chosen number. Literal class names, so Tailwind
 * keeps them. Unset or 1 is the single column the block always had (no gap, as before).
 */
const GRID_CLASSES = {
  '1': 'mb-4 grid grid-cols-1',
  '2': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2',
  '3': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3',
  '4': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4',
} as const;

const TEXT_ALIGN_CLASSES = { left: undefined, center: 'text-center', right: 'text-right' } as const;

/**
 * carrierCardWrapper: an optional heading and intro, then the cards: Auto, or 1 to 4 columns.
 * With a gap or alignment set (studio-admin.md §25), the shared list layout.
 */
export default function CarrierCardWrapperView({
  editable = {},
  headline,
  description,
  cardGrid,
  gap,
  itemsAlign,
  textAlign,
  cards,
}: {
  editable?: Record<string, string>;
  headline?: string | null;
  description?: string | null;
  cardGrid?: keyof typeof GRID_CLASSES | 'auto' | null;
  gap?: ListGap | null;
  itemsAlign?: ListAlign | null;
  textAlign?: keyof typeof TEXT_ALIGN_CLASSES | null;
  cards: CarrierCardSlot[];
}) {
  const align = textAlign ? TEXT_ALIGN_CLASSES[textAlign] : undefined;
  return (
    <div {...editable} className="contentMain">
      {headline && <h2 className={align}>{headline}</h2>}
      {description && <p className={align}>{description}</p>}

      {!keepsOldLayout({ gap, align: itemsAlign }, [null]) ? (
        <ListRow
          layout={listLayout({ columns: cardGrid, gap, align: itemsAlign }, '1')}
          cards={cards}
        />
      ) : cardGrid === 'auto' ? (
        <div className={AUTO_ROW}>
          {cards.map(({ key, node }) => (
            <div key={key} className={AUTO_ITEM}>
              <Suspense fallback={CARRIER_CARD_FALLBACK}>{node}</Suspense>
            </div>
          ))}
        </div>
      ) : (
        <div className={GRID_CLASSES[cardGrid ?? '1'] ?? GRID_CLASSES['1']}>
          {cards.map(({ key, node }) => (
            <Suspense key={key} fallback={CARRIER_CARD_FALLBACK}>
              {node}
            </Suspense>
          ))}
        </div>
      )}
    </div>
  );
}

/** Cards in the shared list layout (listLayout.ts), each waiting for the carrier API alone. */
export function ListRow({
  layout,
  cards,
  className = 'mb-4',
}: {
  layout: ReturnType<typeof listLayout>;
  cards: CarrierCardSlot[];
  className?: string;
}) {
  return (
    <div className={`${className} ${layout.container}`} style={layout.style}>
      {cards.map(({ key, node }) => (
        <div key={key} className={layout.item}>
          <Suspense fallback={CARRIER_CARD_FALLBACK}>{node}</Suspense>
        </div>
      ))}
    </div>
  );
}
