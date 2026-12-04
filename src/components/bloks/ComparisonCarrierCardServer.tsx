import { fetchCarrierStats } from "@/lib/carriers/api";

import ComparisonCarrierCardClient from "./ComparisonCarrierCard";
import type { ComparedCarrier } from "./ComparisonCarrierCardView";

interface ComparisonCarrierCardServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok comparisonCarrierCard on the server: fetches the stats of each carrier. */
export default async function ComparisonCarrierCardServer({
  blok,
  productType,
  isCarrierPage,
}: ComparisonCarrierCardServerProps) {
  const carrierSlugs: string[] = blok.comparsionItems?.carriers || [];
  if (carrierSlugs.length === 0) return null;

  const results = await Promise.all(
    carrierSlugs.map(async (slug) => ({ slug, stats: await fetchCarrierStats(slug) }))
  );

  return (
    <ComparisonCarrierCardClient
      blok={blok}
      carriersData={results.filter((d): d is ComparedCarrier => d.stats !== null)}
      vertical={blok.vertical || blok.comparsionItems?.vertical || productType}
      isCarrierPage={isCarrierPage}
    />
  );
}
