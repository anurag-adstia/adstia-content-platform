"use client";

import { storyblokEditable } from "@storyblok/react";

import ComparisonCarrierCardView, { type ComparedCarrier } from "./ComparisonCarrierCardView";

interface ComparisonCarrierCardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  carriersData?: ComparedCarrier[];
  vertical?: string;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok comparisonCarrierCard → ComparisonCarrierCardView. */
export default function ComparisonCarrierCard({
  blok,
  carriersData,
  vertical,
  productType,
  isCarrierPage,
}: ComparisonCarrierCardProps) {
  return (
    <ComparisonCarrierCardView
      editable={storyblokEditable(blok) as Record<string, string>}
      carriers={blok.comparsionItems?.carriers || []}
      carriersData={carriersData ?? []}
      vertical={
        vertical || productType || blok.vertical || blok.comparsionItems?.vertical || "auto"
      }
      isCarrierPage={isCarrierPage}
    />
  );
}
