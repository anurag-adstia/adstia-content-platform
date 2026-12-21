import type { Page } from '@adstia/types';

import { fetchCarrierReviews, fetchCarrierStats } from '@/lib/carriers/api';
import { prosConsOf } from '@/lib/carriers/cards';
import { carrierProductSchema, carrierRatingSchema } from '@/lib/carriers/schema';
import { mediaUrl } from '@/lib/content/media';
import { pagePath } from '@/lib/content/paths';
import { pageTypeOf } from '@/lib/content/pageType';

/**
 * The carrier's Product (rating and reviews) on its own review page, and nowhere else: review
 * markup belongs on the page about what is reviewed, so a guide that lists ten carriers marks up
 * none of them. One Product a page, however many of its cards show the carrier.
 *
 * The carrier API knows a carrier by its review page's path (/car-insurance/companies/geico),
 * which is also what its cards name.
 */

type Data = Record<string, unknown>;

/** The carrier API's name for a page's product type, where they differ. */
const VERTICAL_OF: Record<string, string> = { car: 'auto' };

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A carrier review page: its type says so (or, saved before page types, its template). */
export const isCarrierPage = (doc: Page): boolean =>
  Boolean(pageTypeOf(doc)?.carrierReview ?? doc.template === 'carrier');

/** The page's first card for `carrier`, at any depth of its sections. */
function ownCard(value: unknown, carrier: string, depth = 0): Data | null {
  if (depth > 12) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = ownCard(item, carrier, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (!isRecord(value)) return null;
  const config = value.carrier_config;
  if (
    isRecord(config) &&
    typeof config.carrier === 'string' &&
    pagePath(config.carrier) === carrier
  ) {
    return value;
  }
  for (const [key, child] of Object.entries(value)) {
    // Referenced pages (a card's carrier page) are other documents: not this page's cards.
    if (key === 'carrierReference') continue;
    const found = ownCard(child, carrier, depth + 1);
    if (found) return found;
  }
  return null;
}

/** The Product JSON-LD of a carrier review page, or null (another page, or no rating). */
export async function carrierPageProduct(doc: Page): Promise<Record<string, unknown> | null> {
  const carrier = pagePath(doc.path);
  if (!carrier || carrier === '/' || !isCarrierPage(doc)) return null;

  const card = ownCard(doc.body, carrier);
  const config = isRecord(card?.carrier_config) ? card.carrier_config : {};
  const vertical =
    (typeof config.vertical === 'string' && config.vertical) ||
    (doc.productType ? (VERTICAL_OF[doc.productType] ?? doc.productType) : 'auto');
  const [stats, { reviews }] = await Promise.all([
    fetchCarrierStats(carrier),
    fetchCarrierReviews(carrier, vertical),
  ]);
  const prosCons = prosConsOf(doc.widgetContent?.prosCons?.[0]);
  return (
    carrierProductSchema({
      reviews,
      vertical,
      stats,
      description: doc.metaDescription,
      logoUrl: mediaUrl(card?.carrierLogo),
      pros: prosCons?.pros ?? [],
      cons: prosCons?.cons ?? [],
    }) ?? carrierRatingSchema(vertical, stats)
  );
}
