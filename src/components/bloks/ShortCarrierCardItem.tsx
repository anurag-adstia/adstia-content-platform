"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import { storyblokEditable } from "@storyblok/react/rsc";
import Button from "@/components/ui/Button";
import { CarrierStats } from "@/lib/db_queries";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { ArrowRight, ProIcon, ConIcon } from "@/icons";
import { proxyImage } from "@/utils/proxyImage";

// Map productType → quiz redirect URL
const QUIZ_URLS: Record<string, string> = {
  car: "/quiz/car-insurance-quiz",
  auto: "/quiz/car-insurance-quiz",
  home: "/quiz/home-insurance-quiz",
  life: "/quiz/life-insurance-quiz",
  pet: "/quiz/pet-insurance-quiz",
  health: "/quiz/health-insurance-quiz",
  medicare: "/quiz/medicare-quiz",
  renters: "/quiz/renter-insurance-quiz",
};

interface ShortCarrierCardItemProps {
  blok: any;
  stats: CarrierStats | null;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function ShortCarrierCardItem({
  blok,
  stats: initialStats,
  productType,
  isCarrierPage,
}: ShortCarrierCardItemProps) {
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<CarrierStats | null>(initialStats || null);
  const [isPending, startTransition] = useTransition();

  const carrierSlug = blok.carrier_config?.carrier;
  const vertical = blok.carrier_config?.vertical || "auto";
  const logoFile = blok.carrierLogo?.filename;
  const widgetContentData = blok.carrierReference?.[0]?.content?.widgetContent?.[0];

  // Process Best For Tags - fallback if not provided
  const bestForTags = useMemo(() => {
    const raw = blok.bestForTags?.[0]?.item;
    if (!raw) return [];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [blok.bestForTags]);

  // Process Pros/Cons from the prosCons field
  const prosCons = blok.prosCons?.[0];
  const pros = useMemo(() => {
    const raw = prosCons?.pros?.[0]?.item;
    if (!raw) return [];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [prosCons]);

  const cons = useMemo(() => {
    const raw = prosCons?.cons?.[0]?.item;
    if (!raw) return [];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [prosCons]);

  const prosTitle = prosCons?.prosTitle || "Pros";
  const consTitle = prosCons?.consTitle || "Cons";

  useEffect(() => {
    setMounted(true);
    if (!stats && carrierSlug) {
      const fetchStats = async () => {
        try {
          const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";
          const params = new URLSearchParams({ page_slug: carrierSlug });
          const response = await fetch(`${API_BASE_URL}/api/carriers/stats?${params.toString()}`);
          if (response.ok) {
            const data = await response.json();
            if (data.stats) setStats(data.stats);
          }
        } catch (error) {
          console.error("[ShortCarrierCardItem] Client fetch failed:", error);
        }
      };
      fetchStats();
    }
  }, [carrierSlug, stats]);

  if (!stats) {
    return (
      <div
        {...storyblokEditable(blok)}
        className="border-neutrals-100 flex min-h-10 flex-col items-center justify-center rounded-4xl border bg-white p-12 shadow-sm"
      >
        <p className="text-neutrals-500 text-sm font-medium">
          Loading data for <strong>{carrierSlug || "carrier"}</strong>...
        </p>
      </div>
    );
  }

  return (
    <div
      {...storyblokEditable(blok)}
      suppressHydrationWarning
      className="border-neutrals-100 relative mx-auto mb-12 max-w-6xl rounded-4xl border bg-white px-4 py-8 font-sans shadow-sm md:p-8"
    >
      {/* Top Bar: Logo and Main CTA */}
      <div className="flex flex-col items-center justify-between gap-4 pb-4 md:flex-row md:gap-0">
        <div className="flex items-center gap-4">
          {logoFile ? (
            <div className="flex-none">
              <img
                src={proxyImage(logoFile)}
                alt={stats.name}
                suppressHydrationWarning
                className="h-8 object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : stats.logo_url && !stats.logo_url.includes("placeholder") ? (
            <div className="flex-none">
              <img
                src={proxyImage(stats.logo_url)}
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
            href={isCarrierPage && productType ? (QUIZ_URLS[productType.toLowerCase()] ?? stats?.page_slug ?? "/") : (stats?.page_slug || "/")}
            variant="primary"
            className="paragraphMD-bold hover:scale-105! active:scale-95! md:max-w-[200px] md:min-w-[200px] p-4! rounded-4xl! w-full"
          >
            Compare Quotes
            <ArrowRight className="ml-2 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>

      {/* Content: Description */}
      <div className="border-neutrals-200 mb-4 md:border-b">
        {blok.headline && (
          <h3 className="paragraphLG-bold text-neutrals-900 mb-2">{blok.headline}</h3>
        )}
        <div className="paragraphMD text-neutrals-600 leading-relaxed">
          <RichTextRenderer content={widgetContentData?.carrierDescription} />
        </div>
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
              IQ Score{" "}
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
              Liability Only{" "}
              <span className="border-neutrals-500 flex h-3 w-3 items-center justify-center rounded-full border text-[9px] font-bold">
                i
              </span>
            </span>
            <div className="flex items-baseline" suppressHydrationWarning>
              <span className="paragraph-bold text-neutrals-900">
                $
                {stats.avg_liability_price
                  ? Math.round(Number(stats.avg_liability_price))
                  : "225"}
              </span>
              <span className="text-neutrals-400 ml-0.5 text-[12px]">/mo</span>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 py-4 md:ml-3 md:py-0">
            <span className="text-neutrals-500 flex items-center gap-1 text-[10px] font-bold uppercase">
              Full Coverage{" "}
              <span className="border-neutrals-500 flex h-3 w-3 items-center justify-center rounded-full border text-[9px] font-bold">
                i
              </span>
            </span>
            <div className="flex items-baseline" suppressHydrationWarning>
              <span className="paragraph-bold text-neutrals-900">
                $
                {stats.avg_full_coverage_price
                  ? Math.round(Number(stats.avg_full_coverage_price))
                  : "289"}
              </span>
              <span className="text-neutrals-400 ml-0.5 text-[12px]">/mo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pros/Cons Section */}
      <div className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid overflow-hidden rounded-[14px] border md:grid-cols-2">
        <div className="pros bg-secondary-50 p-[24px]">
          <h4 className="paragraphMD-bold mb-4">{widgetContentData?.prosCons[0].prosTitle}</h4>
          <ul className="space-y-3 pl-0">
            {widgetContentData?.prosCons[0].pros.map((pro: { item: string }, idx: number) => (
              <li key={idx} className="flex items-start gap-3">
                <ProIcon />
                <span className="text-neutrals-600 text-sm leading-relaxed font-bold">{pro.item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="cons p-[24px]">
          <h4 className="paragraphMD-bold mb-4">{widgetContentData?.prosCons[0].consTitle}</h4>
          <ul className="space-y-3 pl-0">
            {widgetContentData?.prosCons[0].cons.map((con: { item: string }, idx: number) => (
              <li key={idx} className="flex items-start gap-3">
                <ConIcon />
                <span className="text-neutrals-600 text-sm leading-relaxed font-bold">{con.item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
