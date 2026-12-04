"use client";

import { storyblokEditable } from "@storyblok/react";

import type { StatePrice } from "@/lib/db_queries";

import MapCarrierCardView from "./MapCarrierCardView";

interface MapCarrierCardItemProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  statePrices?: StatePrice[];
}

/** Storyblok mapCarrierCardItem → MapCarrierCardView. */
export default function MapCarrierCardItem({ blok, statePrices }: MapCarrierCardItemProps) {
  return (
    <MapCarrierCardView
      editable={storyblokEditable(blok) as Record<string, string>}
      carrier={blok.carrier_config?.carrier}
      statePrices={statePrices ?? []}
    />
  );
}
