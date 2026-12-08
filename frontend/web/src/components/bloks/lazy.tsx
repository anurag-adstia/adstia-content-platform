'use client';

import dynamic from 'next/dynamic';

/**
 * Interactive block views, each in its own chunk (docs/architecture/performance.md). The site is
 * one route, so every client component it can render would otherwise ship to every page: the US
 * map (d3) and the charts went to all 107 pages for the few that show them. next/dynamic in a
 * client module splits them; the server still renders each view in the page's HTML (ssr stays
 * on), and the browser loads a view's code only on pages that contain it.
 */
export const MapCarrierCardView = dynamic(() => import('./MapCarrierCardView'));
export const CarrierCardSmallView = dynamic(() => import('./CarrierCardSmallView'));
export const DetailedCarrierCardView = dynamic(() => import('./DetailedCarrierCardView'));
export const ReviewsCarrierCardView = dynamic(() => import('./ReviewsCarrierCardView'));
export const ShortCarrierCardView = dynamic(() => import('./ShortCarrierCardView'));
export const ComparisonCarrierCardView = dynamic(() => import('./ComparisonCarrierCardView'));
export const ChartBarGroupedView = dynamic(() => import('./ChartBarGroupedView'));
export const ChartCircleView = dynamic(() => import('./ChartCircleView'));
export const HorizontalChartBarView = dynamic(() => import('./HorizontalChartBarView'));
export const InsuranceCalculatorView = dynamic(() => import('./InsuranceCalculatorView'));
export const HomeHeroSectionView = dynamic(() => import('./HomeHeroSectionView'));
export const LogoCarouselView = dynamic(() =>
  import('./LogoCarousel').then((mod) => mod.LogoCarouselView),
);
export const TabsView = dynamic(() => import('./Tabs').then((mod) => mod.TabsView));
export const TabsItemView = dynamic(() => import('./Tabs').then((mod) => mod.TabsItemView));
