/**
 * Select options for Payload fields.
 *
 * Where the frontend already defines the allowed values (src/types/select.ts) we reuse them,
 * so the CMS and the components can't drift apart. A few lists add values that exist in the
 * current Storyblok content but are missing from those constants (noted inline).
 */
import {
  HERO_TYPES,
  heroStyle,
  CTA_TYPES,
  breadcrumbPosition,
  productType,
  sectionBgColor,
  sectionPadding,
  IllustratedBlockCardLayout,
  IllustratedBlockCardColor,
  relatedCardLayout,
  relatedMode,
  chartLayout,
  ctaBoxLayout,
  ctaBoxType,
  buttonWidth,
  buttonVariant,
  cardsStyle,
  bgColor,
  textAlign,
  gridCol,
  colType,
} from "../types/select";

type Option = { label: string; value: string };

const toOptions = (values: readonly string[]): Option[] =>
  values.map((value) => ({ label: value, value }));

export const heroTypeOptions = toOptions(HERO_TYPES);
export const heroStyleOptions = toOptions(heroStyle);
export const ctaTypeOptions = toOptions(CTA_TYPES);
export const breadcrumbPositionOptions = toOptions(breadcrumbPosition);
export const productTypeOptions = toOptions(productType);
export const sectionBgColorOptions = toOptions(sectionBgColor);
// "regular" is used by pageSection content in Storyblok but isn't in sectionPadding.
export const sectionPaddingOptions = toOptions([...sectionPadding, "regular"]);
export const illustratedCardLayoutOptions = toOptions(IllustratedBlockCardLayout);
export const illustratedCardColorOptions = toOptions(IllustratedBlockCardColor);
export const relatedCardLayoutOptions = toOptions(relatedCardLayout);
export const relatedModeOptions = toOptions(relatedMode);
export const chartLayoutOptions = toOptions(chartLayout);
export const ctaBoxLayoutOptions = toOptions(ctaBoxLayout);
export const ctaBoxVariantOptions = toOptions(ctaBoxType);
export const buttonWidthOptions = toOptions(buttonWidth);
export const buttonVariantOptions = toOptions(buttonVariant);
export const cardsStyleOptions = toOptions(cardsStyle);
export const bgColorOptions = toOptions(bgColor);
export const textAlignOptions = toOptions(textAlign);
export const gridColOptions = toOptions(gridCol);
export const colTypeOptions = toOptions(colType);

// Values below are not defined in src/types/select.ts; taken from the components and content.
export const pageLayoutOptions = toOptions(["fixed-width"]);
/** Carrier/calculator vertical. Note: car insurance is "auto" here, not "car". */
export const verticalOptions = toOptions([
  "auto",
  "home",
  "life",
  "health",
  "pet",
  "renters",
  "medicare",
]);
export const listArticleLayoutOptions = toOptions(["featured", "grid", "list"]);
export const headlineSizeOptions = toOptions(["headingXL", "headingMD"]);
export const tableColumnTypeOptions = toOptions(["text", "price", "rating"]);
export const calculatorThemeOptions = toOptions(["dark", "light"]);
