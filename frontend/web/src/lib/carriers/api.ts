import type { CarrierCard, CarrierStats, Review, StatePrice } from '@/lib/db_queries';

/**
 * The carrier data API (neon_server): carrier stats, reviews, quoted prices per state.
 *
 * Used on the server by the carrier card blocks (cached for an hour, as before), and in the
 * browser by the card views as a fallback when the server had no data. A failed request is
 * logged and returns the empty value, so a card renders its empty state instead of failing.
 */

/** The external carrier data API. Unset: every request returns the empty value. */
const apiBaseUrl = () => process.env.NEXT_PUBLIC_CARRIERS_API_URL ?? '';

/** Server responses are cached for an hour; in the browser the option is ignored. */
const CACHE: RequestInit = { next: { revalidate: 3600 } } as RequestInit;

async function getJson(path: string, params: Record<string, string | undefined | null>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null) query.append(key, value);
  }
  const baseUrl = apiBaseUrl();
  if (!baseUrl) return null;
  try {
    const response = await fetch(`${baseUrl}${path}?${query.toString()}`, CACHE);
    if (!response.ok) {
      console.error(`[carriers] ${path} responded with ${response.status}`);
      return null;
    }
    return (await response.json()) as Record<string, unknown>;
  } catch (error) {
    console.error(`[carriers] ${path} failed:`, error);
    return null;
  }
}

/** Stats of one carrier, by its page path (e.g. /car-insurance/companies/geico). */
export async function fetchCarrierStats(carrier: string): Promise<CarrierStats | null> {
  const data = await getJson('/api/carriers/stats', { page_slug: carrier });
  return (data?.stats as CarrierStats | undefined) || null;
}

export type CarrierReviews = { reviews: Review[]; total: number };

/** Reviews of one carrier, optionally only those from one state. */
export async function fetchCarrierReviews(
  carrier: string,
  vertical: string | null | undefined,
  stateCode?: string | null,
): Promise<CarrierReviews> {
  const data = await getJson('/api/reviews', {
    page_url: carrier,
    vertical: vertical || '',
    // Only sent when set, as before (an empty state_code would filter everything out).
    state_code: stateCode || undefined,
  });
  return {
    reviews: (data?.reviews as Review[] | undefined) || [],
    total: (data?.total as number | undefined) || 0,
  };
}

/** The latest quote card of one carrier (price, logo, quoted date), optionally for one state. */
export async function fetchCarrierQuoteCard(
  carrier: string,
  stateCode?: string | null,
): Promise<CarrierCard | null> {
  const data = await getJson('/api/carriers/cards-small', {
    page_slug: carrier,
    state_code: stateCode || undefined,
  });
  return (data?.cards as CarrierCard[] | undefined)?.[0] || null;
}

/** Average prices of one carrier in each state. */
export async function fetchCarrierStatePrices(carrier: string): Promise<StatePrice[]> {
  const data = await getJson('/api/carriers/state-prices', { page_slug: carrier });
  return Array.isArray(data?.prices) ? (data.prices as StatePrice[]) : [];
}
