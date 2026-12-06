import { Suspense, type ReactNode } from 'react';

/** One card in a carrier card list; `key` must be unique in the list. */
export type CarrierCardSlot = { key: string; node: ReactNode };

/** Shown while a card waits for the carrier API. */
export const CARRIER_CARD_FALLBACK = (
  <div className="bg-neutrals-50 border-neutrals-100 h-64 animate-pulse rounded-4xl border p-4" />
);

/** carrierCardWrapper: an optional heading and intro, then the cards in one column. */
export default function CarrierCardWrapperView({
  editable = {},
  headline,
  description,
  cards,
}: {
  editable?: Record<string, string>;
  headline?: string | null;
  description?: string | null;
  cards: CarrierCardSlot[];
}) {
  return (
    <div {...editable} className="contentMain">
      {headline && <h2>{headline}</h2>}
      {description && <p>{description}</p>}

      <div className="mb-4 grid grid-cols-1">
        {cards.map(({ key, node }) => (
          <Suspense key={key} fallback={CARRIER_CARD_FALLBACK}>
            {node}
          </Suspense>
        ))}
      </div>
    </div>
  );
}
