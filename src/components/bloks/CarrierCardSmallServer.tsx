import { CarrierStats, CarrierCard } from "@/lib/db_queries";
import CarrierCardSmall from "./CarrierCardSmall";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface CarrierCardSmallServerProps {
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

export default async function CarrierCardSmallServer({
  blok,
  productType,
  isCarrierPage,
}: CarrierCardSmallServerProps) {
  const carrierConfig = blok.carrierName;
  const carrierSlug = carrierConfig?.carrier;
  const stateList: string | undefined = blok.stateList;

  let stats: CarrierStats | null = null;
  let card: CarrierCard | null = null;

  if (carrierSlug) {
    try {
      // Fetch stats
      const statsParams = new URLSearchParams({ page_slug: carrierSlug });
      const statsResponse = await fetch(`${API_BASE_URL}/api/carriers/stats?${statsParams.toString()}`, {
        next: { revalidate: 3600 },
      });
      if (statsResponse.ok) {
        const data = await statsResponse.json();
        stats = data.stats || null;
      }

      // Fetch card data (description, quoted date, logo, price)
      const cardParams = new URLSearchParams({ page_slug: carrierSlug });
      if (stateList) {
        cardParams.append("state_code", stateList);
      }
      const cardResponse = await fetch(`${API_BASE_URL}/api/carriers/cards-small?${cardParams.toString()}`, {
        next: { revalidate: 3600 },
      });
      if (cardResponse.ok) {
        const data = await cardResponse.json();
        card = data.cards?.[0] || null;
      }
    } catch (error) {
      console.error("[CarrierCardSmallServer] SSR fetch failed:", error);
    }
  }

  return <CarrierCardSmall blok={{ ...blok, stats, productType }} stats={stats} card={card} productType={productType} isCarrierPage={isCarrierPage} />;
}
