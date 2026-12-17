/**
 * Allowed values for select fields. Shared by the cms (Payload select options) and the
 * frontend (component prop types), so the two can't drift apart.
 * Ported from affordableplans-payload: src/types/select.ts + src/payload/fields/options.ts.
 */

export const HERO_TYPES = ['hero-1', 'hero-2', 'hero-3', 'hero-4'] as const;
export const HERO_STYLES = ['dark', 'light'] as const;
export const CTA_TYPES = ['zipform', 'link', 'none'] as const;
export const BREADCRUMB_POSITIONS = ['hero', 'footer', 'both'] as const;
export const PRODUCT_TYPES = [
  'car',
  'pet',
  'home',
  'health',
  'renters',
  'life',
  'medicare',
] as const;
export const SECTION_BG_COLORS = ['dark', 'medium', 'light'] as const;
/** "regular" exists in migrated pageSection content. */
export const SECTION_PADDINGS = ['none', 'small', 'medium', 'large', 'regular'] as const;
export const ILLUSTRATED_CARD_LAYOUTS = ['list', 'grid'] as const;
export const ILLUSTRATED_CARD_COLORS = ['dark', 'medium', 'light'] as const;
export const RELATED_CARD_LAYOUTS = ['list', 'grid'] as const;
export const RELATED_MODES = ['auto', 'manual'] as const;
export const CHART_LAYOUTS = ['horizontal', 'vertical'] as const;
export const CTA_BOX_LAYOUTS = ['dark', 'light'] as const;
export const CTA_BOX_VARIANTS = ['simple', 'zip'] as const;
export const BUTTON_WIDTHS = ['auto', 'full', 'cta'] as const;
export const BUTTON_VARIANTS = ['primary', 'secondary'] as const;
export const CARDS_STYLES = ['solid', 'border'] as const;
export const BG_COLORS = ['dark', 'medium', 'light'] as const;
export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export const GRID_COLS = ['1', '2', '3', '4'] as const;
/** The Layout section of list blocks (studio-admin.md §25): columns, gap, where a short row sits. */
export const LIST_COLUMNS = ['auto', '1', '2', '3', '4'] as const;
export const LIST_GAPS = ['small', 'medium', 'large'] as const;
export const LIST_ALIGNS = ['left', 'center', 'right'] as const;
/** The Style section of every block (studio-admin.md §26): space above/below, hide on a device. */
export const BLOCK_SPACES = ['none', 'small', 'medium', 'large'] as const;
export const BLOCK_HIDE_ON = ['phone', 'desktop'] as const;
export const COL_TYPES = ['row', 'col'] as const;
export const PAGE_LAYOUTS = ['fixed-width'] as const;
/**
 * A page body's wrapper (dynamic-pages.md Phase 2): element, class and how the hero is wrapped,
 * as each old template rendered them, so pages moved onto a body keep their HTML.
 */
export const PAGE_STYLES = ['home', 'about', 'hub', 'archive', 'article', 'legal'] as const;
/** schema.org type of the page's wrapper (microdata). */
export const PAGE_SCHEMA_TYPES = ['Article', 'AboutPage', 'WebPage'] as const;
/** What the page passes to its blocks: nothing, its product and state, or "carrier page". */
export const BLOCK_CONTEXTS = ['none', 'product', 'carrier'] as const;
/**
 * The page's JSON-LD (dynamic-pages.md §7): `article` is an Article and its research Dataset,
 * the others one schema.org object of that type.
 */
export const STRUCTURED_DATA = [
  'article',
  'webPage',
  'aboutPage',
  'collectionPage',
  'none',
] as const;
/**
 * What a page type's pages do (dynamic-pages.md §7), for code that used to test template names:
 * articles are listed (hubs, archives, related articles) and AI can write them; carrier reviews
 * have the carrier widget and carrier cards pick from them; the homepage is the one page at `/`.
 */
export const PAGE_TYPE_FEATURES = ['article', 'carrierReview', 'homepage'] as const;
/**
 * The body settings that stand in for each old template (dynamic-pages.md Phase 3): the page's
 * settings when it moves onto a body, and what an empty setting means meanwhile. Transitional:
 * page types bring their own defaults in Phase 4, and this goes with the template field.
 */
export const TEMPLATE_BODY_SETTINGS: Record<
  string,
  {
    pageStyle: (typeof PAGE_STYLES)[number];
    schemaType?: (typeof PAGE_SCHEMA_TYPES)[number];
    blockContext: (typeof BLOCK_CONTEXTS)[number];
  }
> = {
  home: { pageStyle: 'home', blockContext: 'none' },
  about: { pageStyle: 'about', schemaType: 'AboutPage', blockContext: 'none' },
  blog: { pageStyle: 'hub', blockContext: 'none' },
  archive: { pageStyle: 'archive', blockContext: 'none' },
  insurance: { pageStyle: 'article', blockContext: 'product' },
  carrier: { pageStyle: 'article', schemaType: 'Article', blockContext: 'carrier' },
  legal: { pageStyle: 'legal', schemaType: 'WebPage', blockContext: 'none' },
};
/** Carrier/calculator vertical. Car insurance is "auto" here, not "car". */
export const VERTICALS = ['auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare'] as const;
export const LIST_ARTICLE_LAYOUTS = ['featured', 'grid', 'list'] as const;
export const HEADLINE_SIZES = ['headingXL', 'headingMD'] as const;
export const TABLE_COLUMN_TYPES = ['text', 'price', 'rating'] as const;
export const CALCULATOR_THEMES = ['dark', 'light'] as const;
export const ABOUT_SECTION_LAYOUTS = ['1', '2'] as const;

/** Design tokens usable as chart colors (a hex value is also allowed). */
export const COLOR_TOKENS = [
  'primary_50',
  'primary_100',
  'primary_200',
  'primary_300',
  'primary_400',
  'primary_500',
  'primary_600',
  'secondary_50',
  'secondary_100',
  'secondary_200',
  'secondary_300',
  'secondary_400',
  'secondary_500',
  'neutrals_50',
  'neutrals_100',
  'neutrals_200',
  'neutrals_300',
  'neutrals_400',
  'neutrals_500',
] as const;

export type HeroType = (typeof HERO_TYPES)[number];
export type HeroStyle = (typeof HERO_STYLES)[number];
export type CtaType = (typeof CTA_TYPES)[number];
export type ProductType = (typeof PRODUCT_TYPES)[number];
export type SectionBgColor = (typeof SECTION_BG_COLORS)[number];
export type SectionPadding = (typeof SECTION_PADDINGS)[number];
export type Vertical = (typeof VERTICALS)[number];
export type ColorToken = (typeof COLOR_TOKENS)[number];
