import { Suspense, type ReactNode } from 'react';

/** One card in a carrier card list; `key` must be unique in the list. */
export type CarrierCardSlot = { key: string; node: ReactNode };

/** Shown while a card waits for the carrier API. */
export const CARRIER_CARD_FALLBACK = (
  <div className="bg-neutrals-50 border-neutrals-100 h-64 animate-pulse rounded-4xl border p-4" />
);

/**
 * Cards per row: one on phones, then up to the chosen number. Literal class names, so Tailwind
 * keeps them. Unset or 1 is the single column the block always had (no gap, as before).
 */
const GRID_CLASSES = {
  '1': 'mb-4 grid grid-cols-1',
  '2': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2',
  '3': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3',
  '4': 'mb-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4',
} as const;

const TEXT_ALIGN_CLASSES = { left: undefined, center: 'text-center', right: 'text-right' } as const;

/** carrierCardWrapper: an optional heading and intro, then the cards in 1 to 4 columns. */
export default function CarrierCardWrapperView({
  editable = {},
  headline,
  description,
  cardGrid,
  textAlign,
  cards,
}: {
  editable?: Record<string, string>;
  headline?: string | null;
  description?: string | null;
  cardGrid?: keyof typeof GRID_CLASSES | null;
  textAlign?: keyof typeof TEXT_ALIGN_CLASSES | null;
  cards: CarrierCardSlot[];
}) {
  const align = textAlign ? TEXT_ALIGN_CLASSES[textAlign] : undefined;
  return (
    <div {...editable} className="contentMain">
      {headline && <h2 className={align}>{headline}</h2>}
      {description && <p className={align}>{description}</p>}

      <div className={GRID_CLASSES[cardGrid ?? '1'] ?? GRID_CLASSES['1']}>
        {cards.map(({ key, node }) => (
          <Suspense key={key} fallback={CARRIER_CARD_FALLBACK}>
            {node}
          </Suspense>
        ))}
      </div>
    </div>
  );
}
