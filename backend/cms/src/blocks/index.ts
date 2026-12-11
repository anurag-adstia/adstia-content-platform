import type { Block } from 'payload';

import {
  CarrierCardSmall,
  CarrierCardWrapper,
  ComparisonCarrierCard,
  DetailedCarrierCardItem,
  MapCarrierCardItem,
  ReviewsCarrierCardItem,
  ShortCarrierCardItem,
  SmallCarrierCardGrid,
} from './carriers';
import { ChartBarGrouped, ChartBarHorizontal, ChartCircle } from './charts';
import {
  Accordion,
  Button,
  CardsWrapper,
  ContentSection,
  CtaBox,
  Faq,
  FileEmbed,
  IllustratedCard,
  InsuranceCalculator,
  LogoCarousel,
  NestedContentSection,
  ProsCons,
  QuickFacts,
  SimpleTable,
  Sources,
  Tabs,
} from './content';
import { withStyle } from '../fields/style';
import {
  ArticleArchive,
  ArticleBody,
  ArticleHub,
  ColumnSection,
  Hero,
  LegalText,
} from './pageLayout';
import { HomeHeroSection, PageSection } from './sections';

/**
 * All blocks, registered once on the Payload config (`config.blocks`) and referenced by slug
 * from `blocks` fields (`blockReferences`) and from rich text (`BlocksFeature`). Registering
 * them once keeps the admin fast and lets blocks nest recursively (e.g. a contentSection inside
 * an accordion inside a contentSection), as they do in the Storyblok content.
 */
/** Puts blocks under a heading in the admin's block picker, each with the Style section (§26). */
const inGroup = (group: string, list: Block[]): Block[] =>
  list.map((block) => withStyle({ ...block, admin: { ...block.admin, group } }));

export const blocks: Block[] = [
  ...inGroup('Page layout', [
    Hero,
    ArticleBody,
    ArticleHub,
    ArticleArchive,
    LegalText,
    ColumnSection,
  ]),
  ...inGroup('Content', [
    Accordion,
    Button,
    CardsWrapper,
    ContentSection,
    CtaBox,
    Faq,
    FileEmbed,
    IllustratedCard,
    InsuranceCalculator,
    LogoCarousel,
    NestedContentSection,
    ProsCons,
    QuickFacts,
    SimpleTable,
    Sources,
    Tabs,
  ]),
  ...inGroup('Charts', [ChartBarGrouped, ChartBarHorizontal, ChartCircle]),
  ...inGroup('Carrier cards', [
    CarrierCardWrapper,
    CarrierCardSmall,
    ComparisonCarrierCard,
    DetailedCarrierCardItem,
    MapCarrierCardItem,
    ReviewsCarrierCardItem,
    ShortCarrierCardItem,
    SmallCarrierCardGrid,
  ]),
  ...inGroup('Page sections', [HomeHeroSection, PageSection]),
];
