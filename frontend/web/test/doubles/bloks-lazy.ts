// Test double for src/components/bloks/lazy.tsx (aliased in vitest.config.ts): the same views,
// imported directly. renderToStaticMarkup does not wait for next/dynamic chunks, so the lazy
// versions would render empty here; in Next they render in full on the server.
export { default as MapCarrierCardView } from '@/components/bloks/MapCarrierCardView';
export { default as CarrierCardSmallView } from '@/components/bloks/CarrierCardSmallView';
export { default as DetailedCarrierCardView } from '@/components/bloks/DetailedCarrierCardView';
export { default as ReviewsCarrierCardView } from '@/components/bloks/ReviewsCarrierCardView';
export { default as ShortCarrierCardView } from '@/components/bloks/ShortCarrierCardView';
export { default as ComparisonCarrierCardView } from '@/components/bloks/ComparisonCarrierCardView';
export { default as ChartBarGroupedView } from '@/components/bloks/ChartBarGroupedView';
export { default as ChartCircleView } from '@/components/bloks/ChartCircleView';
export { default as HorizontalChartBarView } from '@/components/bloks/HorizontalChartBarView';
export { default as InsuranceCalculatorView } from '@/components/bloks/InsuranceCalculatorView';
export { default as HomeHeroSectionView } from '@/components/bloks/HomeHeroSectionView';
export { LogoCarouselView } from '@/components/bloks/LogoCarousel';
export { TabsItemView, TabsView } from '@/components/bloks/Tabs';
