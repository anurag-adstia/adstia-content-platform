/**
 * Block slugs and where each block may be used. Slugs are stored in content as `blockType`:
 * never rename one once content exists. Names match the original Storyblok components (some
 * misspellings, like "accordian", are kept on purpose).
 */

export const BLOCK_SLUGS = [
  // Content
  'accordian',
  'button',
  'cardsWrapper',
  'contentSection',
  'ctaBox',
  'faq',
  'illustratedCard',
  'insuranceCalculator',
  'logoCarousel',
  'nestedContentSection',
  'prosconsBlok',
  'quickFacts',
  'simpleTable',
  'sources',
  'tabs',
  // Charts
  'chartBarGrouped',
  'chartBarHorizontal',
  'chartCircle',
  // Carrier cards
  'carrierCardWrapper',
  'carrierCardSmall',
  'comparisonCarrierCard',
  'DetailedCarrierCardItem',
  'mapCarrierCardItem',
  'reviewsCarrierCardItem',
  'shortCarrierCardItem',
  'smallCarrierCardGrid',
  // Page sections
  'homeHeroSection',
  'pageSection',
] as const;

export type BlockSlug = (typeof BLOCK_SLUGS)[number];

/*
 * Blocks embedded in rich text. Lexical can't handle cycles (an editor that allows a block
 * whose own rich text allows that block again), so rich-text blocks come in three tiers:
 *
 *   FULL (top-level rich text)  = MID + accordian, cardsWrapper, tabs
 *   MID  (accordion answers)    = LEAF + nestedContentSection
 *   LEAF (everything deeper)    = blocks with no block-enabled rich text of their own
 */
export const LEAF_RICH_TEXT_BLOCK_SLUGS = [
  'button',
  'carrierCardWrapper',
  'chartBarGrouped',
  'chartBarHorizontal',
  'chartCircle',
  'comparisonCarrierCard',
  'ctaBox',
  'faq',
  'illustratedCard',
  'insuranceCalculator',
  'logoCarousel',
  'prosconsBlok',
  'quickFacts',
  'reviewsCarrierCardItem',
  'simpleTable',
] as const satisfies readonly BlockSlug[];

export const MID_RICH_TEXT_BLOCK_SLUGS = [
  ...LEAF_RICH_TEXT_BLOCK_SLUGS,
  'nestedContentSection',
] as const satisfies readonly BlockSlug[];

export const FULL_RICH_TEXT_BLOCK_SLUGS = [
  ...MID_RICH_TEXT_BLOCK_SLUGS,
  'accordian',
  'cardsWrapper',
  'tabs',
] as const satisfies readonly BlockSlug[];

/** Allowed in carrierCardWrapper.carrierCard. */
export const CARRIER_CARD_BLOCK_SLUGS = [
  'DetailedCarrierCardItem',
  'carrierCardSmall',
  'comparisonCarrierCard',
  'mapCarrierCardItem',
  'reviewsCarrierCardItem',
  'shortCarrierCardItem',
  'smallCarrierCardGrid',
] as const satisfies readonly BlockSlug[];

/** Allowed in contentSections[].contentSection on insurance and carrier pages. */
export const CONTENT_SECTION_BLOCK_SLUGS = [
  'contentSection',
  'carrierCardWrapper',
  'sources',
] as const satisfies readonly BlockSlug[];

/** Allowed in the homepage's sections. */
export const HOME_SECTION_BLOCK_SLUGS = [
  'homeHeroSection',
  'logoCarousel',
  'pageSection',
] as const satisfies readonly BlockSlug[];

/** Allowed in pageSection.innerSection. */
export const INNER_SECTION_BLOCK_SLUGS = [
  'logoCarousel',
  'tabs',
] as const satisfies readonly BlockSlug[];
