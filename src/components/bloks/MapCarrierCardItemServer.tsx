import MapCarrierCardItemClient from "./MapCarrierCardItem";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface MapCarrierCardItemServerProps {
  blok: any;
  productType?: string;
}

export default async function MapCarrierCardItemServer({
  blok,
  productType,
}: MapCarrierCardItemServerProps) {
  const { carrier } = blok.carrier_config || {};

  if (!carrier) return null;

  let statePrices: any[] = [];

  try {
    const params = new URLSearchParams({ page_slug: carrier });
    const response = await fetch(`${API_BASE_URL}/api/carriers/state-prices?${params.toString()}`, {
      next: { revalidate: 3600 },
    });

    if (response.ok) {
      const data = await response.json();
      statePrices = data.prices || [];
    }
  } catch (error) {
    console.error("[MapCarrierCardItemServer] Failed to fetch from neon_server:", error);
  }

  return (
    <MapCarrierCardItemClient blok={blok} statePrices={statePrices} productType={productType} />
  );
}
