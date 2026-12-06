import { Suspense } from 'react';

import { CARRIER_CARD_FALLBACK, type CarrierCardSlot } from './CarrierCardWrapperView';

/** smallCarrierCardGrid: small carrier cards in a grid. */
export default function SmallCarrierCardGridView({
  editable = {},
  cards,
}: {
  editable?: Record<string, string>;
  cards: CarrierCardSlot[];
}) {
  return (
    <div {...editable} className="carrierCardGrid">
      {cards.map(({ key, node }) => (
        <Suspense key={key} fallback={CARRIER_CARD_FALLBACK}>
          {node}
        </Suspense>
      ))}
    </div>
  );
}
