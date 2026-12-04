import { fetchCarrierQuoteCard, fetchCarrierStats } from "@/lib/carriers/api";

import CarrierCardSmall from "./CarrierCardSmall";

interface CarrierCardSmallServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok carrierCardSmall on the server: fetches the carrier data, then renders the card. */
export default async function CarrierCardSmallServer({
  blok,
  productType,
  isCarrierPage,
}: CarrierCardSmallServerProps) {
  const carrier: string | undefined = blok.carrierName?.carrier;
  const [stats, card] = carrier
    ? await Promise.all([
        fetchCarrierStats(carrier),
        fetchCarrierQuoteCard(carrier, blok.stateList),
      ])
    : [null, null];

  return (
    <CarrierCardSmall
      blok={{ ...blok, stats, productType }}
      stats={stats}
      card={card}
      productType={productType}
      isCarrierPage={isCarrierPage}
    />
  );
}
