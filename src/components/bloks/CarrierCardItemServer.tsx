import JsonLd from "@/components/ui/JsonLd";
import { fetchCarrierReviews, fetchCarrierStats } from "@/lib/carriers/api";
import { detailedCardSchema } from "@/lib/carriers/schema";

import CarrierCardItemClient from "./CarrierCardItem";

interface CarrierCardItemServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok DetailedCarrierCardItem on the server: fetches the carrier data and its JSON-LD. */
export default async function CarrierCardItemServer({
  blok,
  productType,
  isCarrierPage,
}: CarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};
  if (!carrier) return null;

  const [{ reviews, total }, stats] = await Promise.all([
    fetchCarrierReviews(carrier, vertical, blok.stateList),
    fetchCarrierStats(carrier),
  ]);

  const carrierPage = blok.carrierReference?.[0]?.content;
  const prosCons = carrierPage?.widgetContent?.[0]?.prosCons?.[0];
  const productSchema = detailedCardSchema({
    reviews,
    vertical: vertical || "auto",
    stats,
    description: carrierPage?.metaDescription,
    logoUrl: blok.carrierLogo?.filename,
    pros: (prosCons?.pros ?? []).map((pro: { item?: string }) => pro?.item),
    cons: (prosCons?.cons ?? []).map((con: { item?: string }) => con?.item),
  });

  return (
    <>
      {productSchema && <JsonLd data={productSchema} id={`product-schema-${carrier}`} />}
      <CarrierCardItemClient
        blok={blok}
        initialStats={stats}
        initialReviews={reviews}
        initialTotalReviews={total}
        productType={productType}
        isCarrierPage={isCarrierPage}
      />
    </>
  );
}
