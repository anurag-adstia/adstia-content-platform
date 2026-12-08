'use client';

import dynamic from 'next/dynamic';

/** The Swiper slider of related articles, loaded in the browser only (Swiper is client-only). */
export const RelatedArticlesSlider = dynamic(() => import('./RelatedArticlesSlider'), {
  loading: () => <div className="bg-neutrals-50 h-[400px] w-full animate-pulse rounded-2xl" />,
  ssr: false,
});
