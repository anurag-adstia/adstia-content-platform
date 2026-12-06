/** Payload select options built from the shared value lists in @adstia/blocks. */
import {
  ABOUT_SECTION_LAYOUTS,
  BG_COLORS,
  BREADCRUMB_POSITIONS,
  BUTTON_VARIANTS,
  BUTTON_WIDTHS,
  CALCULATOR_THEMES,
  CARDS_STYLES,
  CHART_LAYOUTS,
  COL_TYPES,
  CTA_BOX_LAYOUTS,
  CTA_BOX_VARIANTS,
  CTA_TYPES,
  GRID_COLS,
  HEADLINE_SIZES,
  HERO_STYLES,
  HERO_TYPES,
  ILLUSTRATED_CARD_COLORS,
  ILLUSTRATED_CARD_LAYOUTS,
  LIST_ARTICLE_LAYOUTS,
  PAGE_LAYOUTS,
  PRODUCT_TYPES,
  RELATED_CARD_LAYOUTS,
  RELATED_MODES,
  SECTION_BG_COLORS,
  SECTION_PADDINGS,
  TABLE_COLUMN_TYPES,
  TEXT_ALIGNS,
  VERTICALS,
} from '@adstia/blocks';

type Option = { label: string; value: string };

const toOptions = (values: readonly string[]): Option[] =>
  values.map((value) => ({ label: value, value }));

export const heroTypeOptions = toOptions(HERO_TYPES);
export const heroStyleOptions = toOptions(HERO_STYLES);
export const ctaTypeOptions = toOptions(CTA_TYPES);
export const breadcrumbPositionOptions = toOptions(BREADCRUMB_POSITIONS);
export const productTypeOptions = toOptions(PRODUCT_TYPES);
export const sectionBgColorOptions = toOptions(SECTION_BG_COLORS);
export const sectionPaddingOptions = toOptions(SECTION_PADDINGS);
export const illustratedCardLayoutOptions = toOptions(ILLUSTRATED_CARD_LAYOUTS);
export const illustratedCardColorOptions = toOptions(ILLUSTRATED_CARD_COLORS);
export const relatedCardLayoutOptions = toOptions(RELATED_CARD_LAYOUTS);
export const relatedModeOptions = toOptions(RELATED_MODES);
export const chartLayoutOptions = toOptions(CHART_LAYOUTS);
export const ctaBoxLayoutOptions = toOptions(CTA_BOX_LAYOUTS);
export const ctaBoxVariantOptions = toOptions(CTA_BOX_VARIANTS);
export const buttonWidthOptions = toOptions(BUTTON_WIDTHS);
export const buttonVariantOptions = toOptions(BUTTON_VARIANTS);
export const cardsStyleOptions = toOptions(CARDS_STYLES);
export const bgColorOptions = toOptions(BG_COLORS);
export const textAlignOptions = toOptions(TEXT_ALIGNS);
export const gridColOptions = toOptions(GRID_COLS);
export const colTypeOptions = toOptions(COL_TYPES);
export const pageLayoutOptions = toOptions(PAGE_LAYOUTS);
export const verticalOptions = toOptions(VERTICALS);
export const listArticleLayoutOptions = toOptions(LIST_ARTICLE_LAYOUTS);
export const headlineSizeOptions = toOptions(HEADLINE_SIZES);
export const tableColumnTypeOptions = toOptions(TABLE_COLUMN_TYPES);
export const calculatorThemeOptions = toOptions(CALCULATOR_THEMES);
export const aboutSectionLayoutOptions = toOptions(ABOUT_SECTION_LAYOUTS);
