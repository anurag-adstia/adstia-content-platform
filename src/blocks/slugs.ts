/**
 * Block slugs, kept in their own module so rich-text editors and blocks can reference each
 * other by slug without circular imports. Slugs match the Storyblok component names.
 */

/*
 * Blocks embedded inside rich text (Storyblok "blok" nodes inside richtext fields).
 *
 * Lexical can't handle cycles (an editor that allows a block whose own rich text allows that
 * block again): type generation, the import map and the admin schema map recurse forever.
 * So rich-text blocks come in three tiers:
 *
 *   FULL (top-level rich text)  = LEAF + accordian, cardsWrapper, tabs, nestedContentSection
 *   MID  (accordion answers)    = LEAF + nestedContentSection
 *   LEAF (everything deeper)    = blocks with no block-enabled rich text of their own
 *
 * A contentSection embedded in rich text is the `nestedContentSection` block (same fields as
 * contentSection, but its content uses the LEAF editor). This covers every nesting pattern in
 * the current Storyblok content (max depth 3: accordian > contentSection > illustratedCard).
 */
export const LEAF_RICH_TEXT_BLOCK_SLUGS = [
  "button",
  "carrierCardWrapper",
  "chartBarGrouped",
  "chartBarHorizontal",
  "chartCircle",
  "comparisonCarrierCard",
  "ctaBox",
  "faq",
  "illustratedCard",
  "insuranceCalculator",
  "logoCarousel",
  "prosconsBlok",
  "quickFacts",
  "reviewsCarrierCardItem",
  "simpleTable",
] as const;

export const MID_RICH_TEXT_BLOCK_SLUGS = [
  ...LEAF_RICH_TEXT_BLOCK_SLUGS,
  "nestedContentSection",
] as const;

export const FULL_RICH_TEXT_BLOCK_SLUGS = [
  ...MID_RICH_TEXT_BLOCK_SLUGS,
  "accordian",
  "cardsWrapper",
  "tabs",
] as const;

/** Allowed in carrierCardWrapper.carrierCard. */
export const CARRIER_CARD_BLOCK_SLUGS = [
  "DetailedCarrierCardItem",
  "carrierCardSmall",
  "comparisonCarrierCard",
  "mapCarrierCardItem",
  "reviewsCarrierCardItem",
  "shortCarrierCardItem",
  "smallCarrierCardGrid",
] as const;

/** Allowed in contentSections[].contentSection on insurance and carrier pages. */
export const CONTENT_SECTION_BLOCK_SLUGS = [
  "contentSection",
  "carrierCardWrapper",
  "sources",
] as const;

/** Allowed in the homepage's sections. */
export const HOME_SECTION_BLOCK_SLUGS = ["homeHeroSection", "logoCarousel", "pageSection"] as const;

/** Allowed in pageSection.innerSection. */
export const INNER_SECTION_BLOCK_SLUGS = ["logoCarousel", "tabs"] as const;
