"use client";

import { storyblokEditable } from "@storyblok/react/rsc";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { linesOf, prosConsOf } from "@/lib/carriers/cards";
import type { CarrierStats, Review } from "@/lib/db_queries";

import DetailedCarrierCardView from "./DetailedCarrierCardView";

interface CarrierCardItemProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  initialStats?: CarrierStats | null;
  initialReviews?: Review[];
  initialTotalReviews?: number;
  productType?: string;
  isCarrierPage?: boolean;
}

/**
 * Storyblok DetailedCarrierCardItem → DetailedCarrierCardView. The advice comes from the
 * carrier's page (carrierReference, resolved by Storyblok), its "driverFeel" widget.
 */
export default function CarrierCardItem({
  blok,
  initialStats,
  initialReviews,
  initialTotalReviews,
  productType,
  isCarrierPage,
}: CarrierCardItemProps) {
  const widget = blok.carrierReference?.[0]?.content?.widgetContent?.[0];
  return (
    <DetailedCarrierCardView
      editable={storyblokEditable(blok) as Record<string, string>}
      uid={blok._uid}
      carrier={blok.carrier_config?.carrier}
      vertical={blok.carrier_config?.vertical}
      logoUrl={blok.carrierLogo?.filename}
      cardExpanded={!!blok.cardExpanded}
      bestForTags={linesOf(blok.bestForTags)}
      driverFeel={widget?.howDriverFeelContent}
      prosCons={prosConsOf(widget?.prosCons?.[0])}
      editorialReview={<RichTextRenderer content={widget?.editorialReview} />}
      productType={productType}
      isCarrierPage={isCarrierPage}
      initialStats={initialStats ?? null}
      initialReviews={initialReviews ?? []}
      initialTotalReviews={initialTotalReviews}
    />
  );
}
