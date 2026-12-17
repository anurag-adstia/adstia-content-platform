import {
  ChartBarGroupedBlock,
  ChartBarHorizontalBlock,
  ChartCircleBlock,
  InsuranceCalculatorBlock,
} from './charts';
import {
  CarrierCardSmallBlock,
  CarrierCardWrapperBlock,
  ComparisonCarrierCardBlock,
  DetailedCarrierCardBlock,
  MapCarrierCardBlock,
  ReviewsCarrierCardBlock,
  ShortCarrierCardBlock,
  SmallCarrierCardGridBlock,
} from './carriers';
import { ButtonBlock, ContentSectionBlock, SourcesBlock } from './content';
import { FileBlock } from './file';
import {
  AccordionBlock,
  CardsWrapperBlock,
  CtaBoxBlock,
  FaqBlock,
  IllustratedCardBlock,
  ProsConsBlock,
  QuickFactsBlock,
  SimpleTableBlock,
} from './containers';
import {
  ArticleArchiveBlock,
  ArticleBodyBlock,
  ArticleHubBlock,
  ColumnSectionBlock,
  HeroBlock,
  LegalTextBlock,
} from './pageLayout';
import { HomeHeroSectionBlock, LogoCarouselBlock, PageSectionBlock, TabsBlock } from './sections';
import type { BlockRegistry } from './types';

/**
 * Native renderers for CMS blocks. Each one renders the same view component as its Storyblok
 * counterpart in components/bloks, so the site looks the same.
 *
 * Grows as blocks are ported (P2). A page whose blocks are not all here falls back to the
 * Storyblok converter (see coverage.ts).
 */
export const blockRegistry: BlockRegistry = {
  hero: HeroBlock,
  articleBody: ArticleBodyBlock,
  articleHub: ArticleHubBlock,
  articleArchive: ArticleArchiveBlock,
  legalText: LegalTextBlock,
  columnSection: ColumnSectionBlock,
  chartBarGrouped: ChartBarGroupedBlock,
  chartBarHorizontal: ChartBarHorizontalBlock,
  chartCircle: ChartCircleBlock,
  insuranceCalculator: InsuranceCalculatorBlock,
  accordian: AccordionBlock,
  cardsWrapper: CardsWrapperBlock,
  ctaBox: CtaBoxBlock,
  faq: FaqBlock,
  file: FileBlock,
  illustratedCard: IllustratedCardBlock,
  prosconsBlok: ProsConsBlock,
  quickFacts: QuickFactsBlock,
  simpleTable: SimpleTableBlock,
  button: ButtonBlock,
  contentSection: ContentSectionBlock,
  nestedContentSection: ContentSectionBlock,
  sources: SourcesBlock,
  pageSection: PageSectionBlock,
  homeHeroSection: HomeHeroSectionBlock,
  logoCarousel: LogoCarouselBlock,
  tabs: TabsBlock,
  carrierCardWrapper: CarrierCardWrapperBlock,
  smallCarrierCardGrid: SmallCarrierCardGridBlock,
  carrierCardSmall: CarrierCardSmallBlock,
  DetailedCarrierCardItem: DetailedCarrierCardBlock,
  shortCarrierCardItem: ShortCarrierCardBlock,
  reviewsCarrierCardItem: ReviewsCarrierCardBlock,
  mapCarrierCardItem: MapCarrierCardBlock,
  comparisonCarrierCard: ComparisonCarrierCardBlock,
};
