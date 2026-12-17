'use client';

import { useEffect, useState, type ReactNode } from 'react';

import Button from '@/components/ui/Button';
import { useHasMounted } from '@/components/ui/useHasMounted';
import { ArrowRight, ConIcon, ProIcon } from '@/icons';
import { fetchCarrierStats } from '@/lib/carriers/api';
import { compareHref, type CarrierProsCons } from '@/lib/carriers/cards';
import type { CarrierStats } from '@/lib/db_queries';
import { fixedImage } from '@/utils/responsiveImage';

export type ShortCarrierCardViewProps = {
  editable?: Record<string, string>;
  /** Carrier page path, e.g. /car-insurance/companies/geico. */
  carrier: string;
  /** The editor's logo; else the carrier API's. */
  logoUrl?: string | null;
  headline?: string | null;
  /** From the carrier's page: its description, pros and cons. */
  carrierDescription?: ReactNode;
  prosCons?: CarrierProsCons | null;
  productType?: string | null;
  isCarrierPage?: boolean;
  /** Fetched on the server; the browser fetches it only when it is missing. */
  stats: CarrierStats | null;
};

/** shortCarrierCardItem: carrier stats, description, pros and cons. */
export default function ShortCarrierCardView({
  editable = {},
  carrier,
  logoUrl,
  headline,
  carrierDescription,
  prosCons,
  productType,
  isCarrierPage,
  stats: initialStats,
}: ShortCarrierCardViewProps) {
  const mounted = useHasMounted();
  const [stats, setStats] = useState<CarrierStats | null>(initialStats || null);

  // Fallback for when the server had no data (API down, or the Storyblok visual editor).
  useEffect(() => {
    if (initialStats || !carrier) return;
    fetchCarrierStats(carrier).then((data) => data && setStats(data));
  }, [initialStats, carrier]);

  if (!stats) {
    return (
      <div
        {...editable}
        className="border-neutrals-100 flex min-h-10 flex-col items-center justify-center rounded-4xl border bg-white p-12 shadow-sm"
      >
        <p className="text-neutrals-500 text-sm font-medium">
          Loading data for <strong>{carrier || 'carrier'}</strong>...
        </p>
      </div>
    );
  }

  return (
    <div
      {...editable}
      suppressHydrationWarning
      className="border-neutrals-100 relative mx-auto mb-12 max-w-6xl rounded-4xl border bg-white px-4 py-8 font-sans shadow-sm md:p-8"
    >
      {/* Top Bar: Logo and Main CTA */}
      <div className="flex flex-col items-center justify-between gap-4 pb-4 md:flex-row md:gap-0">
        <div className="flex items-center gap-4">
          {logoUrl ? (
            <div className="flex-none">
              {/* eslint-disable-next-line @next/next/no-img-element -- logos come through the image proxy */}
              <img
                {...fixedImage(logoUrl, 200)}
                alt={stats.name}
                suppressHydrationWarning
                className="h-8 object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : stats.logo_url && !stats.logo_url.includes('placeholder') ? (
            <div className="flex-none">
              {/* eslint-disable-next-line @next/next/no-img-element -- logos come through the image proxy */}
              <img
                {...fixedImage(stats.logo_url, 200)}
                alt={stats.name}
                suppressHydrationWarning
                className="h-8 object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="bg-primary-100 text-primary-700 flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold">
                {stats.name?.charAt(0)}
              </div>
              <h2 className="text-neutrals-900 text-2xl font-bold tracking-tight">{stats.name}</h2>
            </div>
          )}
        </div>
        <div className="flex w-full gap-3 md:w-auto">
          <Button
            href={compareHref({ isCarrierPage, productType }, stats?.page_slug)}
            variant="primary"
            className="paragraphMD-bold w-full rounded-4xl! p-4! hover:scale-105! active:scale-95! md:max-w-[200px] md:min-w-[200px]"
          >
            Compare Quotes
            <ArrowRight className="ml-2 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>

      {/* Content: Description */}
      <div className="border-neutrals-200 mb-4 md:border-b">
        {headline && <h3 className="paragraphLG-bold text-neutrals-900 mb-2">{headline}</h3>}
        <div className="paragraphMD text-neutrals-600 leading-relaxed">{carrierDescription}</div>
      </div>

      {/* Quick Stats Grid */}
      <div className="mb-4 pb-4">
        <div className="border-neutrals-200 grid grid-cols-2 overflow-hidden rounded-[14px] border md:grid-cols-4 md:rounded-none md:border-0">
          <div className="border-neutrals-200 flex flex-col items-center justify-center gap-2 border-r border-b py-4 md:border-b-0 md:py-0">
            <span className="text-neutrals-500 text-[10px] font-bold uppercase">User Reviews</span>
            <div className="flex items-center gap-1" suppressHydrationWarning>
              <span className="paragraph-bold text-neutrals-900 leading-none">
                {Number(stats.avg_experience_rating).toFixed(1)}
              </span>
              <div className="flex flex-col items-start leading-none">
                <span className="text-[12px] text-[#FACC15]">★★★★★</span>
                <span className="text-[11px] font-bold text-[#006FEC]">
                  {mounted ? stats.total_reviews.toLocaleString() : stats.total_reviews} reviews
                </span>
              </div>
            </div>
          </div>
          <div className="border-neutrals-200 flex flex-col items-center justify-center gap-1 border-b py-4 md:ml-3 md:border-r md:border-b-0 md:py-0">
            <span className="text-neutrals-500 flex items-center gap-1 text-[10px] font-bold uppercase">
              IQ Score{' '}
              <span className="border-neutrals-500 flex h-3 w-3 items-center justify-center rounded-full border text-[9px] font-bold">
                i
              </span>
            </span>
            <div className="flex items-baseline">
              <span className="paragraph-bold text-neutrals-900">8.5</span>
              <span className="text-neutrals-400 ml-0.5 text-[12px]">/10</span>
            </div>
          </div>
          <div className="border-neutrals-200 flex flex-col items-center justify-center gap-1 border-r py-4 md:ml-3 md:py-0">
            <span className="text-neutrals-500 flex items-center gap-1 text-[10px] font-bold uppercase">
              Liability Only{' '}
              <span className="border-neutrals-500 flex h-3 w-3 items-center justify-center rounded-full border text-[9px] font-bold">
                i
              </span>
            </span>
            <div className="flex items-baseline" suppressHydrationWarning>
              <span className="paragraph-bold text-neutrals-900">
                ${stats.avg_liability_price ? Math.round(Number(stats.avg_liability_price)) : '225'}
              </span>
              <span className="text-neutrals-400 ml-0.5 text-[12px]">/mo</span>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 py-4 md:ml-3 md:py-0">
            <span className="text-neutrals-500 flex items-center gap-1 text-[10px] font-bold uppercase">
              Full Coverage{' '}
              <span className="border-neutrals-500 flex h-3 w-3 items-center justify-center rounded-full border text-[9px] font-bold">
                i
              </span>
            </span>
            <div className="flex items-baseline" suppressHydrationWarning>
              <span className="paragraph-bold text-neutrals-900">
                $
                {stats.avg_full_coverage_price
                  ? Math.round(Number(stats.avg_full_coverage_price))
                  : '289'}
              </span>
              <span className="text-neutrals-400 ml-0.5 text-[12px]">/mo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pros/Cons Section */}
      <div className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid overflow-hidden rounded-[14px] border md:grid-cols-2">
        <div className="pros bg-secondary-50 p-[24px]">
          <h4 className="paragraphMD-bold mb-4">{prosCons?.prosTitle}</h4>
          <ul className="space-y-3 pl-0">
            {prosCons?.pros.map((pro, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <ProIcon />
                <span className="text-neutrals-600 text-sm leading-relaxed font-bold">{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="cons p-[24px]">
          <h4 className="paragraphMD-bold mb-4">{prosCons?.consTitle}</h4>
          <ul className="space-y-3 pl-0">
            {prosCons?.cons.map((con, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <ConIcon />
                <span className="text-neutrals-600 text-sm leading-relaxed font-bold">{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
