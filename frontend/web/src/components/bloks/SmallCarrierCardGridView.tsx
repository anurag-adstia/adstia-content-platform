import { Suspense } from 'react';

import { CARRIER_CARD_FALLBACK, ListRow, type CarrierCardSlot } from './CarrierCardWrapperView';
import { keepsOldLayout, listLayout, type ListLayout } from './listLayout';

/**
 * smallCarrierCardGrid: small carrier cards in a grid (up to 3 per row). With anything set in
 * its Layout section (studio-admin.md §25), the shared list layout.
 */
export default function SmallCarrierCardGridView({
  editable = {},
  layout = {},
  cards,
}: {
  editable?: Record<string, string>;
  layout?: ListLayout;
  cards: CarrierCardSlot[];
}) {
  if (!keepsOldLayout(layout, [null])) {
    return (
      <div {...editable}>
        <ListRow layout={listLayout(layout, '3')} cards={cards} className="mb-8" />
      </div>
    );
  }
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
