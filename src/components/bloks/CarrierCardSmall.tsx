"use client";

import { storyblokEditable } from "@storyblok/react/rsc";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import type { CarrierCard, CarrierStats } from "@/lib/db_queries";

import CarrierCardSmallView from "./CarrierCardSmallView";

interface CarrierCardSmallProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  stats?: CarrierStats | null;
  card?: CarrierCard | null;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok carrierCardSmall → CarrierCardSmallView (its plugin field is called carrierName). */
export default function CarrierCardSmall({
  blok,
  stats,
  card,
  productType,
  isCarrierPage,
}: CarrierCardSmallProps) {
  return (
    <CarrierCardSmallView
      editable={storyblokEditable(blok) as Record<string, string>}
      carrier={blok.carrierName?.carrier}
      stateList={blok.stateList}
      logoUrl={blok.logo?.filename}
      description={<RichTextRenderer content={blok.description} />}
      buttonText={blok.ButtonText}
      productType={productType || blok.productType || "auto"}
      isCarrierPage={isCarrierPage}
      stats={stats || blok.stats || null}
      card={card || blok.card || null}
    />
  );
}
