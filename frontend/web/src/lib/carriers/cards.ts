/** Helpers shared by the carrier card views and their mappers (browser and server). */

/** Product type or vertical → quiz page. */
const QUIZ_URLS: Record<string, string> = {
  car: '/quiz/car-insurance-quiz',
  auto: '/quiz/car-insurance-quiz',
  home: '/quiz/home-insurance-quiz',
  life: '/quiz/life-insurance-quiz',
  pet: '/quiz/pet-insurance-quiz',
  health: '/quiz/health-insurance-quiz',
  medicare: '/quiz/medicare-quiz',
  renters: '/quiz/renter-insurance-quiz',
};

/**
 * Where a card's "Compare" button goes. On a carrier's own page it goes to the quiz for the
 * product type (the reader is already on the carrier page); elsewhere to the carrier's page.
 * `carrierPages` are candidate carrier page paths, best first.
 */
export function compareHref(
  { isCarrierPage, productType }: { isCarrierPage?: boolean; productType?: string | null },
  ...carrierPages: (string | null | undefined)[]
): string {
  if (isCarrierPage && productType) {
    return (
      QUIZ_URLS[productType.toLowerCase()] ??
      carrierPages.find((page) => page !== null && page !== undefined) ??
      '/'
    );
  }
  return carrierPages.find(Boolean) || '/';
}

/** Splits list items into lines, one tag or point per non-empty line. */
export const linesOf = (items: { item?: string | null }[] | null | undefined): string[] =>
  (items ?? []).flatMap(({ item }) =>
    (item ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  );

/** A carrier's pros and cons, as the cards show them. */
export type CarrierProsCons = {
  prosTitle?: string | null;
  consTitle?: string | null;
  pros: string[];
  cons: string[];
};

/** Pros/cons block data (Storyblok or Payload: the same shape) → what the cards show. */
export const prosConsOf = (
  block:
    | {
        prosTitle?: string | null;
        consTitle?: string | null;
        pros?: { item?: string | null }[] | null;
        cons?: { item?: string | null }[] | null;
      }
    | null
    | undefined,
): CarrierProsCons | null =>
  block
    ? {
        prosTitle: block.prosTitle,
        consTitle: block.consTitle,
        pros: (block.pros ?? []).map(({ item }) => item ?? ''),
        cons: (block.cons ?? []).map(({ item }) => item ?? ''),
      }
    : null;
