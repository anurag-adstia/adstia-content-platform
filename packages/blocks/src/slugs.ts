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
  'file',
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
  // Page layout: the parts of a page, as section blocks (dynamic-pages.md §3)
  'hero',
  'articleBody',
  'articleHub',
  'articleArchive',
  'legalText',
  'columnSection',
] as const;

export type BlockSlug = (typeof BLOCK_SLUGS)[number];

/** The groups the studio's block picker lists blocks under, in this order. */
export const BLOCK_GROUPS = [
  'Page layout',
  'Content',
  'Charts',
  'Carrier cards',
  'Page sections',
] as const;
export type BlockGroup = (typeof BLOCK_GROUPS)[number];

/** Each block's picker group (the sections of BLOCK_SLUGS above). */
export const BLOCK_GROUP: Record<BlockSlug, BlockGroup> = {
  accordian: 'Content',
  button: 'Content',
  cardsWrapper: 'Content',
  contentSection: 'Content',
  ctaBox: 'Content',
  faq: 'Content',
  file: 'Content',
  illustratedCard: 'Content',
  insuranceCalculator: 'Content',
  logoCarousel: 'Content',
  nestedContentSection: 'Content',
  prosconsBlok: 'Content',
  quickFacts: 'Content',
  simpleTable: 'Content',
  sources: 'Content',
  tabs: 'Content',
  chartBarGrouped: 'Charts',
  chartBarHorizontal: 'Charts',
  chartCircle: 'Charts',
  carrierCardWrapper: 'Carrier cards',
  carrierCardSmall: 'Carrier cards',
  comparisonCarrierCard: 'Carrier cards',
  DetailedCarrierCardItem: 'Carrier cards',
  mapCarrierCardItem: 'Carrier cards',
  reviewsCarrierCardItem: 'Carrier cards',
  shortCarrierCardItem: 'Carrier cards',
  smallCarrierCardGrid: 'Carrier cards',
  homeHeroSection: 'Page sections',
  pageSection: 'Page sections',
  hero: 'Page layout',
  articleBody: 'Page layout',
  articleHub: 'Page layout',
  articleArchive: 'Page layout',
  legalText: 'Page layout',
  columnSection: 'Page layout',
};

/** The parts of a page as section blocks: a page's body holds these (dynamic-pages.md §3). */
export const PAGE_LAYOUT_BLOCK_SLUGS = [
  'hero',
  'articleBody',
  'articleHub',
  'articleArchive',
  'legalText',
  'columnSection',
] as const satisfies readonly BlockSlug[];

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
  'file',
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

/**
 * Allowed in a page's body: the page layout blocks, the homepage's sections, and the content
 * blocks of an article (Content Section, Carrier Cards, Sources). Content blocks next to each
 * other in a body show together in the article layout, with a table of contents.
 */
export const PAGE_BODY_BLOCK_SLUGS = [
  ...PAGE_LAYOUT_BLOCK_SLUGS,
  'homeHeroSection',
  'logoCarousel',
  'pageSection',
  ...CONTENT_SECTION_BLOCK_SLUGS,
] as const satisfies readonly BlockSlug[];

/** Content blocks: in a body, a run of them shows together in the article layout. */
export const isContentBlockSlug = (slug: unknown): boolean =>
  (CONTENT_SECTION_BLOCK_SLUGS as readonly unknown[]).includes(slug);
