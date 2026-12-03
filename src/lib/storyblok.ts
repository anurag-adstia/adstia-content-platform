import Page from "@/components/pages/Page";
import InsuranceBlok from "@/components/pages/Insurance";
import Feature from "@/components/bloks/Feature";
import Grid from "@/components/bloks/Grid";
import Teaser from "@/components/bloks/Teaser";
import ContentSection from "@/components/bloks/ContentSection";
import ContentSectionWrapper from "@/components/bloks/ContentSectionWrapper";
import { apiPlugin, storyblokInit } from "@storyblok/react/rsc";
import Author from "@/components/pages/Author";
import HeroHighlight from "@/components/bloks/HeroHighlight";

//Section
import HeroSection from "@/components/bloks/HeroSection";
import PageSection from "@/components/bloks/PageSection";
import InnerSection from "@/components/bloks/InnerSection";

import LogoCarousel from "@/components/bloks/LogoCarousel";
import SimpleTable from "@/components/bloks/SimpleTable";
import QuickFacts from "@/components/bloks/QuickFacts";
import Accordion from "@/components/bloks/Accordion";
import Faq from "@/components/bloks/Faq";
import IllustratedBlock, { IllustratedBlockItem } from "@/components/bloks/IllustratedBlock";
import Tabs, { TabsItem } from "@/components/bloks/Tabs";
import SourcesSection from "@/components/bloks/SourcesSection";
import ChartBarGrouped from "@/components/bloks/ChartBarGrouped";
import HorizontalChartBar from "@/components/bloks/HorizontalChartBar";
import ChartCircle from "@/components/bloks/CircleChart";
import CtaBox from "@/components/bloks/CtaBox";
import ProsConsBlok from "@/components/bloks/ProsConsBlok";
import ArchiveBlok from "@/components/pages/Archive";
import AboutBlok from "@/components/pages/About";
import SectionWrapper from "@/components/bloks/SectionWrapper";
import CardsWrapper, { CardItem } from "@/components/bloks/CardsWrapper";
import KnowledgeBlok from "@/components/pages/Knowledge";
import HomePageBlok from "@/components/pages/Home";
import ListArticle from "@/components/bloks/ListArticle";
import HomeHeroSection from "@/components/bloks/HomeHeroSection";
import StoryblokButton from "@/components/bloks/Button";
import CarrierCardWrapper from "@/components/bloks/CarrierCardWrapper";
import CarrierCardItemClient from "@/components/bloks/CarrierCardItem";
import ShortCarrierCardItemClient from "@/components/bloks/ShortCarrierCardItem";
import ReviewsCarrierCardItemClient from "@/components/bloks/ReviewsCarrierCardItem";
import MapCarrierCardItemClient from "@/components/bloks/MapCarrierCardItem";
import ComparisonCarrierCardClient from "@/components/bloks/ComparisonCarrierCard";
import CarrierCardSmallClient from "@/components/bloks/CarrierCardSmall";
import SmallCarrierCardGrid from "@/components/bloks/SmallCarrierCardGrid";
import InsuranceCalculator from "@/components/bloks/InsuranceCalculator";
import CarrierBlok from "@/components/pages/Carrier";
import LegalPageBlok from "@/components/pages/Legal";

const isServer = typeof window === "undefined";

const components: any = {
  heroHighlight: HeroHighlight,
  heroSection: HeroSection,
  archivePage: ArchiveBlok,
  insurancePage: InsuranceBlok,
  page: Page,
  author: Author,
  feature: Feature,
  grid: Grid,
  teaser: Teaser,
  contentSection: ContentSection,
  contentSectionWrapper: ContentSectionWrapper,
  logoCarousel: LogoCarousel,
  simpleTable: SimpleTable,
  quickFacts: QuickFacts,
  accordion: Accordion,
  accordian: Accordion,
  faq: Faq,
  illustratedCard: IllustratedBlock,
  illustratedCardItem: IllustratedBlockItem,
  tabs: Tabs,
  tabsItem: TabsItem,
  sources: SourcesSection,
  chartBarGrouped: ChartBarGrouped,
  chartBarHorizontal: HorizontalChartBar,
  horizontalChart: HorizontalChartBar,
  pageSection: PageSection,
  innerSection: InnerSection,
  chartCircle: ChartCircle,
  ctaBox: CtaBox,
  prosconsBlok: ProsConsBlok,
  listItem: ProsConsBlok,
  aboutPage: AboutBlok,
  sectionWrapper: SectionWrapper,
  sectionsWrapper: SectionWrapper,
  cardsWrapper: CardsWrapper,
  card: CardItem,
  knowledgePage: KnowledgeBlok,
  homePage: HomePageBlok,
  homeHeroSection: HomeHeroSection,
  listarticle: ListArticle,
  button: StoryblokButton,
  carrierCardWrapper: CarrierCardWrapper,
  DetailedCarrierCardItem: CarrierCardItemClient,
  shortCarrierCardItem: ShortCarrierCardItemClient,
  reviewsCarrierCardItem: ReviewsCarrierCardItemClient,
  mapCarrierCardItem: MapCarrierCardItemClient,
  comparisonCarrierCard: ComparisonCarrierCardClient,
  carrierCardSmall: CarrierCardSmallClient,
  smallCarrierCardGrid: SmallCarrierCardGrid,
  insuranceCalculator: InsuranceCalculator,
  insurance_calculator: InsuranceCalculator,
  carrierPage: CarrierBlok,
  legalPage: LegalPageBlok,
};

// On server, replace with the RSC version for better performance
if (isServer) {
  try {
    // Using require to prevent this from being bundled into the client
    const CarrierCardItemServer = require("@/components/bloks/CarrierCardItemServer").default;
    components.DetailedCarrierCardItem = CarrierCardItemServer;

    const ShortCarrierCardItemServer =
      require("@/components/bloks/ShortCarrierCardItemServer").default;
    components.shortCarrierCardItem = ShortCarrierCardItemServer;

    const ReviewsCarrierCardItemServer =
      require("@/components/bloks/ReviewsCarrierCardItemServer").default;
    components.reviewsCarrierCardItem = ReviewsCarrierCardItemServer;

    const MapCarrierCardItemServer = require("@/components/bloks/MapCarrierCardItemServer").default;
    components.mapCarrierCardItem = MapCarrierCardItemServer;

    const ComparisonCarrierCardServer =
      require("@/components/bloks/ComparisonCarrierCardServer").default;
    components.comparisonCarrierCard = ComparisonCarrierCardServer;

    const CarrierCardSmallServer = require("@/components/bloks/CarrierCardSmallServer").default;
    components.carrierCardSmall = CarrierCardSmallServer;
  } catch (e) {
    console.warn("Could not load CarrierCardItemServer, falling back to client version", e);
  }
}

export const STORYBLOK_VERSION = "draft";

export const getStoryblokApi = storyblokInit({
  accessToken: process.env.NEXT_PUBLIC_STORYBLOK_CONTENT_API_ACCESS_TOKEN,
  use: [apiPlugin],
  components,
  apiOptions: {
    region: "eu",
  },
  bridge: true,
});
