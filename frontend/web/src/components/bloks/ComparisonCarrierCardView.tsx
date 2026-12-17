'use client';

import { useEffect, useMemo, useState } from 'react';

import Button from '@/components/ui/Button';
import { useHasMounted } from '@/components/ui/useHasMounted';
import { fetchCarrierStats } from '@/lib/carriers/api';
import { compareHref } from '@/lib/carriers/cards';
import type { CarrierStats } from '@/lib/db_queries';
import { fixedImage } from '@/utils/responsiveImage';

export type ComparedCarrier = { slug: string; stats: CarrierStats };

export type ComparisonCarrierCardViewProps = {
  editable?: Record<string, string>;
  /** Carrier page paths to compare, e.g. /car-insurance/companies/geico. */
  carriers: string[];
  /** Stats of the carriers found, fetched on the server. */
  carriersData: ComparedCarrier[];
  /** Vertical of the comparison: on a carrier's page the buttons go to its quiz. */
  vertical: string;
  isCarrierPage?: boolean;
};

/** comparisonCarrierCard: carriers side by side (rating, price, service), with compare buttons. */
export default function ComparisonCarrierCardView({
  editable = {},
  carriers: carrierSlugs,
  carriersData: initialData,
  vertical,
  isCarrierPage,
}: ComparisonCarrierCardViewProps) {
  const mounted = useHasMounted();
  const [carriersData, setCarriersData] = useState<ComparedCarrier[]>(initialData || []);
  const [failedSlugs, setFailedSlugs] = useState<string[]>([]);
  // A fallback fetch is pending (only when the server found none of the carriers).
  const [isPending, setIsPending] = useState(() => !initialData?.length && carrierSlugs.length > 0);

  // Fallback for when the server had no data (API down, or the Storyblok visual editor).
  useEffect(() => {
    if (initialData?.length || carrierSlugs.length === 0) return;
    Promise.all(carrierSlugs.map(async (slug) => ({ slug, stats: await fetchCarrierStats(slug) })))
      .then((results) => {
        const found = results.filter((d): d is ComparedCarrier => d.stats !== null);
        setCarriersData(found);
        setFailedSlugs(carrierSlugs.filter((s) => !found.some((d) => d.slug === s)));
      })
      .finally(() => setIsPending(false));
  }, [initialData, carrierSlugs]);

  // Determine "Special Highlight" - Lowest price or highest rating
  const lowestPriceSlug = useMemo(() => {
    if (!carriersData.length) return null;
    return (
      [...carriersData].sort(
        (a, b) => Number(a.stats.avg_liability_price) - Number(b.stats.avg_liability_price),
      )[0]?.slug ?? null
    );
  }, [carriersData]);

  const highestRatingSlug = useMemo(() => {
    if (!carriersData.length) return null;
    return (
      [...carriersData].sort(
        (a, b) => Number(b.stats.avg_experience_rating) - Number(a.stats.avg_experience_rating),
      )[0]?.slug ?? null
    );
  }, [carriersData]);

  const metrics: { label: string; key: keyof CarrierStats; type: string }[] = [
    { label: 'Overall rating', key: 'avg_experience_rating', type: 'stars_score' },
    { label: 'Average price', key: 'avg_liability_price', type: 'price' },
    { label: 'Value for money', key: 'avg_value_for_money', type: 'star_ratio' },
    { label: 'Coverage options', key: 'avg_coverage_options', type: 'star_ratio' },
    { label: 'Customer service', key: 'avg_customer_service', type: 'star_ratio' },
  ];

  return (
    <div {...editable} className="mb-4" suppressHydrationWarning>
      {failedSlugs.length > 0 && (
        <div className="mb-4 text-center text-sm font-medium text-red-500">
          Note: Could not find data for carrier(s): {failedSlugs.join(', ')}. Please check the
          carrier paths.
        </div>
      )}

      <div
        suppressHydrationWarning
        className="border-neutrals-100 relative flex overflow-hidden rounded-4xl border bg-white shadow-sm"
      >
        {/* Labels Column (Fixed) */}
        <div className="bg-neutrals-50 w-[120px] shrink-0 border-r border-neutral-200 transition-all md:w-[260px]">
          {/* Header Spacer */}
          <div className="h-[80px] border-b border-neutral-200 bg-neutral-50"></div>
          {/* Compare Button Spacer */}
          <div className="flex h-[100px] items-center border-b border-neutral-200 bg-neutral-50 px-4">
            <span className="paragraphXS text-neutrals-900 font-bold tracking-wider uppercase">
              Comparison
            </span>
          </div>
          {/* Metrics Labels */}
          <div suppressHydrationWarning className="flex flex-col">
            {metrics.map((metric, mIdx) => (
              <div
                key={metric.label}
                className={`flex min-h-[70px] items-center px-4 ${mIdx !== metrics.length - 1 ? 'border-b border-neutral-200' : ''} ${metric.label === 'Average price' ? 'hidden md:flex' : ''}`}
              >
                <span className="paragraphXS text-neutrals-500 flex items-center gap-1 font-bold uppercase">
                  {metric.label}
                  {metric.label === 'Average price' && (
                    <span className="border-neutrals-300 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[10px] font-normal">
                      i
                    </span>
                  )}
                </span>
              </div>
            ))}
            {/* Special Highlight Label */}
            <div className="flex min-h-[70px] items-center border-t border-neutral-200 px-4">
              <span className="paragraphXS text-neutrals-500 flex items-center gap-1 font-bold uppercase">
                Special highlight
                <span className="border-neutrals-300 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[10px] font-normal">
                  i
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Carriers Container (Scrollable) */}
        <div className="custom-scrollbar flex-1 overflow-x-auto" suppressHydrationWarning>
          <div className="flex min-w-max flex-nowrap" suppressHydrationWarning>
            {mounted && carriersData.length === 0 && isPending && (
              <div className="flex w-full justify-center py-12">
                <div className="border-primary-100 border-t-primary-500 h-8 w-8 animate-spin rounded-full border-4" />
              </div>
            )}
            {carriersData.map((data) => {
              const { stats, slug } = data;
              const isCheapest = slug === lowestPriceSlug;
              const isBestRated = slug === highestRatingSlug;
              const highlight = isCheapest
                ? 'Cheap Rates'
                : isBestRated
                  ? 'Top Rated'
                  : 'Reliable Choice';

              return (
                <div
                  key={slug}
                  className="flex w-[140px] shrink-0 flex-col border-r border-neutral-200 transition-all last:border-r-0 md:w-[235px]"
                  data-section="comparisonCarrierCard"
                  suppressHydrationWarning
                >
                  {/* Header: Logo & Name */}
                  <div className="flex h-[80px] flex-col items-center justify-center border-b border-neutral-200 bg-white py-4">
                    <div className="relative flex h-[40px] w-[120px] items-center justify-center">
                      {stats.logo_url && !stats.logo_url.includes('placeholder') ? (
                        // eslint-disable-next-line @next/next/no-img-element -- logos come through the image proxy
                        <img
                          {...fixedImage(stats.logo_url, 200)}
                          alt={stats.name}
                          suppressHydrationWarning
                          className="max-h-full max-w-full object-contain"
                          style={{ width: 'auto', height: 'auto' }}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div
                          className="text-primary-600 text-xl font-bold"
                          suppressHydrationWarning
                        >
                          {stats.name}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compare Button */}
                  <div className="flex h-[100px] items-center justify-center border-b border-neutral-200 bg-white px-4 py-4">
                    <Button
                      href={compareHref({ isCarrierPage, productType: vertical }, stats?.page_slug)}
                      text=""
                      variant="primary"
                      width="full"
                      className="bg-secondary-300! py-3.5! text-[14px]! shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 md:text-[16px]!"
                    >
                      <span className="hidden md:inline">Compare Prices</span>
                      <span className="md:hidden">Compare</span>
                    </Button>
                  </div>

                  {/* Metrics List */}
                  <div className="flex flex-col bg-white">
                    {metrics.map((metric, mIdx) => {
                      const value = stats[metric.key];
                      return (
                        <div
                          key={metric.label}
                          className={`flex min-h-[70px] flex-col items-center justify-center py-2 ${mIdx !== metrics.length - 1 ? 'border-b border-neutral-200' : ''} ${metric.label === 'Average price' ? 'hidden md:flex' : ''}`}
                        >
                          {metric.type === 'stars_score' && (
                            <div
                              className="flex flex-col items-center gap-1"
                              suppressHydrationWarning
                            >
                              <div className="flex items-center gap-2">
                                <span className="headingXS">{Number(value).toFixed(1)}</span>
                                <span className="text-[12px] text-[#FF9529]">
                                  {'★'.repeat(Math.round(Number(value)))}
                                  {'☆'.repeat(5 - Math.round(Number(value)))}
                                </span>
                              </div>
                              <span
                                className="paragraphXXS cursor-pointer text-blue-600 underline transition-colors hover:text-blue-700"
                                suppressHydrationWarning
                              >
                                {mounted ? `${stats.total_reviews.toLocaleString()} reviews` : ''}
                              </span>
                            </div>
                          )}

                          {metric.type === 'price' && (
                            <div className="flex items-baseline" suppressHydrationWarning>
                              <span className="headingXS">${Math.round(Number(value) || 65)}</span>
                              <span className="paragraphXS">/mo</span>
                            </div>
                          )}

                          {metric.type === 'star_ratio' && (
                            <div className="flex items-center gap-1" suppressHydrationWarning>
                              <span className="text-[20px] text-[#FF9529]">★</span>
                              <div className="flex items-end">
                                <span className="headingXS">{Number(value).toFixed(1)}</span>
                                <span className="paragraphXS">/5</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Special Highlight Value */}
                    <div className="flex min-h-[90px] flex-col items-center justify-center border-t border-neutral-200 py-2">
                      <span
                        className="bg-secondary-100 text-secondary-500 paragraphXS rounded-full px-4 py-2 transition-transform hover:scale-105"
                        suppressHydrationWarning
                      >
                        {highlight}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
                .custom-scrollbar::-webkit-scrollbar {
                    height: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `,
        }}
      />
    </div>
  );
}
