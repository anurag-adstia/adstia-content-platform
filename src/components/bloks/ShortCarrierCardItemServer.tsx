import JsonLd from "@/components/ui/JsonLd";
import { fetchCarrierStats } from "@/lib/carriers/api";
import { shortCardSchema } from "@/lib/carriers/schema";

import ShortCarrierCardItemClient from "./ShortCarrierCardItem";

interface ShortCarrierCardItemServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok shortCarrierCardItem on the server: fetches the carrier stats and its JSON-LD. */
export default async function ShortCarrierCardItemServer({
  blok,
  productType,
  isCarrierPage,
}: ShortCarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};
  if (!carrier) return null;

  const stats = await fetchCarrierStats(carrier);
  const productSchema = shortCardSchema(vertical || "auto", stats);

  return (
    <>
      {productSchema && <JsonLd data={productSchema} id={`product-schema-short-${carrier}`} />}
      <ShortCarrierCardItemClient
        blok={blok}
        stats={stats}
        productType={productType}
        isCarrierPage={isCarrierPage}
      />
    </>
  );
}
