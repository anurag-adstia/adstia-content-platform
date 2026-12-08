'use client';

import { useEffect, useState, type ReactNode } from 'react';

import Button from '@/components/ui/Button';
import { useHasMounted } from '@/components/ui/useHasMounted';
import { fetchCarrierQuoteCard, fetchCarrierStats } from '@/lib/carriers/api';
import { compareHref } from '@/lib/carriers/cards';
import type { CarrierCard, CarrierStats } from '@/lib/db_queries';
import { fixedImage } from '@/utils/responsiveImage';

export type CarrierCardSmallViewProps = {
  editable?: Record<string, string>;
  /** Carrier page path, e.g. /car-insurance/companies/geico. */
  carrier?: string | null;
  /** The page's state (two-letter code): the quote card is for that state. */
  stateList?: string | null;
  /** The editor's logo, used when the carrier API has none. */
  logoUrl?: string | null;
  /** The editor's description, shown when the carrier API has none. */
  description?: ReactNode;
  buttonText?: string | null;
  productType: string;
  isCarrierPage?: boolean;
  /** Fetched on the server; the browser fetches only what is missing. */
  stats: CarrierStats | null;
  card: CarrierCard | null;
};

const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

/** carrierCardSmall: a carrier's latest quoted price, with a compare button. */
export default function CarrierCardSmallView({
  editable = {},
  carrier,
  stateList,
  logoUrl,
  description,
  buttonText,
  productType,
  isCarrierPage,
  stats: initialStats,
  card: initialCard,
}: CarrierCardSmallViewProps) {
  const mounted = useHasMounted();
  const [stats, setStats] = useState(initialStats);
  const [card, setCard] = useState(initialCard);

  // Fallback for when the server had no data (API down, or the Storyblok visual editor).
  useEffect(() => {
    if (!carrier) return;
    if (!initialStats) {
      fetchCarrierStats(carrier).then((data) => data && setStats(data));
    }
    if (!initialCard) {
      fetchCarrierQuoteCard(carrier, stateList).then((data) => data && setCard(data));
    }
  }, [carrier, stateList, initialStats, initialCard]);

  // Price: the quote card's, then the carrier average, else 0.
  const price = card?.liability_price
    ? Math.round(Number(card.liability_price))
    : stats?.avg_liability_price
      ? Math.round(Number(stats.avg_liability_price))
      : 0;

  const logoSrc = card?.logo_url || logoUrl;
  const carrierName = card?.carrier_name || stats?.name || carrier;

  const quotedDate = card?.quoted_date
    ? formatDate(new Date(card.quoted_date))
    : mounted
      ? formatDate(daysAgo(14))
      : 'recent';

  return (
    <div
      {...editable}
      suppressHydrationWarning
      className="bg-neutrals-100 mx-auto flex h-full max-w-full flex-col justify-between rounded-3xl border border-neutral-200 p-2 md:max-w-md"
      data-section="carrierCardSmall"
    >
      <div>
        {/* Header: Centered Logo */}
        <div className="flex items-center justify-center py-4">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- logos come from the carrier API, through the image proxy
            <img
              {...fixedImage(logoSrc, 200)}
              alt={carrierName || 'Carrier Logo'}
              suppressHydrationWarning
              className="max-h-full max-w-[200px] object-contain"
              style={{ width: 'auto', height: '40px' }}
            />
          ) : (
            <div className="text-primary-600 text-2xl font-bold" suppressHydrationWarning>
              {carrierName}
            </div>
          )}
        </div>

        {/* Content Box */}
        <div className="rounded-4xl border border-neutral-100 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-baseline gap-0.5">
                <span className="headingSM text-primary-400" suppressHydrationWarning>
                  ${price}
                </span>
                <span className="paragraphSM-bold text-primary-400">/mo*</span>
              </div>
            </div>
            <div className="text-right">
              <p className="paragraphSM noMargin">
                Quoted{' '}
                <span className="paragraphSM-bold" suppressHydrationWarning>
                  {quotedDate}
                </span>
              </p>
            </div>
          </div>

          {/* The carrier API's description, else the editor's */}
          <div className="customParagraph mb-4">
            {card?.mini_description ? <p>{card.mini_description}</p> : description}
          </div>
          <hr className="border-neutral-200" />
          <div className="flex justify-center pt-6">
            <Button
              href={compareHref({ isCarrierPage, productType }, card?.page_slug, stats?.page_slug)}
              text={buttonText || 'Compare Quotes'}
              variant="primary"
              width="full"
              className="paragraphMD-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
