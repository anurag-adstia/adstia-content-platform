"use client";

import { storyblokEditable } from "@storyblok/react/rsc";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { prosConsOf } from "@/lib/carriers/cards";
import type { CarrierStats } from "@/lib/db_queries";

import ShortCarrierCardView from "./ShortCarrierCardView";

interface ShortCarrierCardItemProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  stats?: CarrierStats | null;
  productType?: string;
  isCarrierPage?: boolean;
}

/**
 * Storyblok shortCarrierCardItem → ShortCarrierCardView. The description, pros and cons come from
 * the carrier's page (carrierReference, resolved by Storyblok), its "driverFeel" widget.
 */
export default function ShortCarrierCardItem({
  blok,
  stats,
  productType,
  isCarrierPage,
}: ShortCarrierCardItemProps) {
  const widget = blok.carrierReference?.[0]?.content?.widgetContent?.[0];
  return (
    <ShortCarrierCardView
      editable={storyblokEditable(blok) as Record<string, string>}
      carrier={blok.carrier_config?.carrier}
      logoUrl={blok.carrierLogo?.filename}
      headline={blok.headline}
      carrierDescription={<RichTextRenderer content={widget?.carrierDescription} />}
      prosCons={prosConsOf(widget?.prosCons?.[0])}
      productType={productType}
      isCarrierPage={isCarrierPage}
      stats={stats ?? null}
    />
  );
}
