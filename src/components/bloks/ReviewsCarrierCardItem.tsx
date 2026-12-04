"use client";

import { storyblokEditable } from "@storyblok/react/rsc";

import type { Review } from "@/lib/db_queries";

import ReviewsCarrierCardView from "./ReviewsCarrierCardView";

interface ReviewsCarrierCardItemProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  initialReviews?: Review[];
  initialTotal?: number;
}

/** Storyblok reviewsCarrierCardItem → ReviewsCarrierCardView. */
export default function ReviewsCarrierCardItem({
  blok,
  initialReviews,
  initialTotal,
}: ReviewsCarrierCardItemProps) {
  return (
    <ReviewsCarrierCardView
      editable={storyblokEditable(blok) as Record<string, string>}
      uid={blok._uid}
      carrier={blok.carrier_config?.carrier}
      vertical={blok.carrier_config?.vertical}
      stateList={blok.stateList}
      initialReviews={initialReviews ?? []}
      initialTotal={initialTotal ?? 0}
    />
  );
}
