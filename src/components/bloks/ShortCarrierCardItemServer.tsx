import ShortCarrierCardItemClient from "./ShortCarrierCardItem";
import { CarrierStats } from "@/lib/db_queries";
import JsonLd from "../ui/JsonLd";
import getVerticalName from "@/utils/getVerticalName";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface ShortCarrierCardItemServerProps {
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

const generateProductSchema = (vertical: string, stats: CarrierStats | null) => {
  // Only emit schema when we have valid stats with a name and at least one review
  // (aggregateRating is required for Google Product rich results)
  if (!stats || !stats.name || (stats.total_reviews ?? 0) === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": getVerticalName(vertical),
    "brand": {
      "@type": "Brand",
      "name": stats.name
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": Number(stats.avg_experience_rating || 0).toFixed(1),
      "bestRating": 5,
      "reviewCount": stats.total_reviews
    },
  };
};

export default async function ShortCarrierCardItemServer({
  blok,
  productType,
  isCarrierPage,
}: ShortCarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};

  if (!carrier) return null;

  let stats: CarrierStats | null = null;

  try {
    const params = new URLSearchParams({ page_slug: carrier });
    const response = await fetch(`${API_BASE_URL}/api/carriers/stats?${params.toString()}`, {
      next: { revalidate: 3600 },
    });

    if (response.ok) {
      const data = await response.json();
      stats = data.stats || null;
    }
  } catch (error) {
    console.error("[ShortCarrierCardItemServer] Failed to fetch from neon_server:", error);
  }

  const productSchema = generateProductSchema(vertical || "auto", stats);


  return (
    <>
      {productSchema && (
        <JsonLd data={productSchema} id={`product-schema-short-${carrier}`} />
      )}
      <ShortCarrierCardItemClient blok={blok} stats={stats} productType={productType} isCarrierPage={isCarrierPage} />
    </>
  );
}
