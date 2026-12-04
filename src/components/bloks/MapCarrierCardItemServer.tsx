import { fetchCarrierStatePrices } from "@/lib/carriers/api";

import MapCarrierCardItemClient from "./MapCarrierCardItem";

interface MapCarrierCardItemServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
}

/** Storyblok mapCarrierCardItem on the server: fetches the prices per state. */
export default async function MapCarrierCardItemServer({ blok }: MapCarrierCardItemServerProps) {
  const carrier: string | undefined = blok.carrier_config?.carrier;
  if (!carrier) return null;

  const statePrices = await fetchCarrierStatePrices(carrier);
  return <MapCarrierCardItemClient blok={blok} statePrices={statePrices} />;
}
