// HERO
export const HERO_TYPES = ['hero-1', 'hero-2', 'hero-3', 'hero-4'] as const;
export type HeroType = (typeof HERO_TYPES)[number];

export const heroStyle = ['dark', 'light'] as const;
export type HeroStyle = (typeof heroStyle)[number];

//CTA TYPE
export const CTA_TYPES = ['zipform', 'link', 'none'] as const;
export type ctaType = (typeof CTA_TYPES)[number];

export const breadcrumbPosition = ['hero', 'footer', 'both'] as const;
export type breadcrumbPosition = (typeof breadcrumbPosition)[number];

export const productType = ['car', 'pet', 'home', 'health', 'renters', 'life', 'medicare'] as const;
export type productType = (typeof productType)[number];

export const sectionBgColor = ['dark', 'medium', 'light'] as const;
export type sectionBgColor = (typeof sectionBgColor)[number];

export const sectionPadding = ['none', 'small', 'medium', 'large'] as const;
export type sectionPadding = (typeof sectionPadding)[number];

export const IllustratedBlockCardLayout = ['list', 'grid'] as const;
export type IllustratedBlockCardLayout = (typeof IllustratedBlockCardLayout)[number];

export const IllustratedBlockCardColor = ['dark', 'medium', 'light'] as const;
export type IllustratedBlockCardColor = (typeof IllustratedBlockCardColor)[number];

export const relatedCardLayout = ['list', 'grid'] as const;
export type relatedCardLayout = (typeof relatedCardLayout)[number];

export const relatedMode = ['auto', 'manual'] as const;
export type relatedMode = (typeof relatedMode)[number];

export const colorsMode = [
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
export type colorsMode = (typeof colorsMode)[number];

export const chartLayout = ['horizontal', 'vertical'] as const;
export type chartLayout = (typeof chartLayout)[number];

export const ctaBoxLayout = ['dark', 'light'] as const;
export type ctaBoxLayout = (typeof ctaBoxLayout)[number];

export const ctaBoxType = ['simple', 'zip'] as const;
export type ctaBoxType = (typeof ctaBoxType)[number];

export const buttonWidth = ['auto', 'full', 'cta'] as const;
export type buttonWidth = (typeof buttonWidth)[number];

export const buttonVariant = ['primary', 'secondary'] as const;
export type buttonVariant = (typeof buttonVariant)[number];

export const cardsStyle = ['solid', 'border'] as const;
export type cardsStyle = (typeof cardsStyle)[number];

export const bgColor = ['dark', 'medium', 'light'] as const;
export type bgColor = (typeof bgColor)[number];

export const textAlign = ['left', 'center', 'right'] as const;
export type textAlign = (typeof textAlign)[number];

export const gridCol = ['1', '2', '3', '4'] as const;
export type gridCol = (typeof gridCol)[number];

export const colType = ['row', 'col'] as const;
export type colType = (typeof colType)[number];
