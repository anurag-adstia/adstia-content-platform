"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import { storyblokEditable } from "@storyblok/react";
import Button from "@/components/ui/Button";
import { CarrierStats } from "@/lib/db_queries";


interface ComparisonCarrierCardProps {
  blok: any;
  carriersData?: { slug: string; stats: CarrierStats }[];
  vertical?: string;
}

export default function ComparisonCarrierCard({
  blok,
  carriersData: propCarriersData,
  vertical: propVertical,
}: ComparisonCarrierCardProps) {
  const [mounted, setMounted] = useState(false);
  const initialCarriersData = useMemo(() => {
    // 1. Try props
    if (propCarriersData && propCarriersData.length > 0) return propCarriersData;
    // 2. Try blok injection
    if (blok.carriersData && blok.carriersData.length > 0) return blok.carriersData;
    if (blok.comparsionItems?.carriersData && blok.comparsionItems.carriersData.length > 0)
      return blok.comparsionItems.carriersData;

    // 3. Try DOM recovery (Stable data script) for hydration pass
    if (typeof document !== "undefined") {
      const script = document.getElementById(`carriers-data-${blok._uid}`);
      if (script) {
        try {
          return JSON.parse(script.innerHTML);
        } catch (e) {
          /* ignore */
        }
      }
    }

    return [];
  }, [propCarriersData, blok.carriersData, blok.comparsionItems?.carriersData, blok._uid]);

  const stableVertical = useMemo(() => {
    const fromProps = propVertical || blok.vertical || blok.comparsionItems?.vertical;
    if (fromProps) return fromProps;

    // Fallback to URL detection if context is lost
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      if (path.includes("car-") || path.includes("auto")) return "auto";
      if (path.includes("home")) return "home";
      if (path.includes("life")) return "life";
    }
    return "auto";
  }, [propVertical, blok.vertical, blok.comparsionItems?.vertical]);

  const [carriersData, setCarriersData] = useState<{ slug: string; stats: CarrierStats }[]>(
    initialCarriersData
  );

  const [failedSlugs, setFailedSlugs] = useState<string[]>([]);

  const carrierSlugs = useMemo(
    () => blok?.comparsionItems?.carriers || [],
    [blok?.comparsionItems?.carriers]
  );
  const vertical = stableVertical;
  const [isPending, startTransition] = useTransition();

  const fetchData = async () => {
    if (carrierSlugs.length === 0) return;
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";
      const data = await Promise.all(
        carrierSlugs.map(async (slug: string) => {
          const params = new URLSearchParams({ page_slug: slug });
          const response = await fetch(`${API_BASE_URL}/api/carriers/stats?${params.toString()}`);
          if (response.ok) {
            const resData = await response.json();
            return { slug, stats: resData.stats || null };
          }
          return { slug, stats: null };
        })
      );
      setCarriersData(data.filter((d: any) => d.stats !== null) as any);
      setFailedSlugs(carrierSlugs.filter((s: string) => !data.find((d: any) => d.slug === s && d.stats !== null)));
    } catch (error) {
      console.error("[ComparisonCarrierCard] Fetch failed:", error);
    }
  };

  // Data loading status (kept for error reporting only)
  useEffect(() => {
    if (failedSlugs.length > 0) {
      console.warn("[ComparisonCarrierCard] Failed to load data for:", failedSlugs);
    }
  }, [failedSlugs]);

  // Handle initial mount and fallback fetch if data is missing
  useEffect(() => {
    setMounted(true);
    // Only fetch if we truly have no data and have slugs to fetch
    if (carriersData.length === 0 && carrierSlugs.length > 0) {
      startTransition(() => {
        fetchData();
      });
    }
  }, []);

  // Determine "Special Highlight" - Lowest price or highest rating
  const lowestPriceSlug = useMemo(() => {
    if (!carriersData.length) return null;
    return [...carriersData].sort(
      (a, b) => Number(a.stats.avg_liability_price) - Number(b.stats.avg_liability_price)
    )[0].slug;
  }, [carriersData]);

  const highestRatingSlug = useMemo(() => {
    if (!carriersData.length) return null;
    return [...carriersData].sort(
      (a, b) => Number(b.stats.avg_experience_rating) - Number(a.stats.avg_experience_rating)
    )[0].slug;
  }, [carriersData]);

  const metrics = [
    { label: "Overall rating", key: "avg_experience_rating", type: "stars_score" },
    { label: "Average price", key: "avg_liability_price", type: "price" },
    { label: "Value for money", key: "avg_value_for_money", type: "star_ratio" },
    { label: "Coverage options", key: "avg_coverage_options", type: "star_ratio" },
    { label: "Customer service", key: "avg_customer_service", type: "star_ratio" },
  ];


  return (
    <div
      {...storyblokEditable(blok)}
      className="mx-auto my-8 w-full max-w-7xl px-4 md:px-6"
      suppressHydrationWarning
    >
      {failedSlugs.length > 0 && (
        <div className="mb-4 text-center text-sm font-medium text-red-500">
          Note: Could not find data for carrier(s): {failedSlugs.join(", ")}. Please check Storyblok
          slugs.
        </div>
      )}

      <div className="border-neutrals-100 relative flex overflow-hidden rounded-4xl border bg-white shadow-sm">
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
          <div className="flex flex-col">
            {metrics.map((metric, mIdx) => (
              <div
                key={metric.label}
                className={`flex min-h-[90px] items-center px-4 ${mIdx !== metrics.length - 1 ? "border-b border-neutral-200" : ""} ${metric.label === "Average price" ? "hidden md:flex" : ""}`}
              >
                <span className="paragraphXS text-neutrals-500 flex items-center gap-1 font-bold uppercase">
                  {metric.label}
                  {metric.label === "Average price" && (
                    <span className="border-neutrals-300 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[10px] font-normal">
                      i
                    </span>
                  )}
                </span>
              </div>
            ))}
            {/* Special Highlight Label */}
            <div className="flex min-h-[90px] items-center border-t border-neutral-200 px-4">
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
            {carriersData.map((data, index) => {
              const { stats, slug } = data;
              const isCheapest = slug === lowestPriceSlug;
              const isBestRated = slug === highestRatingSlug;
              const highlight = isCheapest
                ? "Cheap Rates"
                : isBestRated
                  ? "Top Rated"
                  : "Reliable Choice";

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
                      {stats.logo_url && !stats.logo_url.includes("placeholder") ? (
                        <img
                          src={stats.logo_url}
                          alt={stats.name}
                          suppressHydrationWarning
                          className="max-h-full max-w-full object-contain"
                          style={{ width: "auto", height: "auto" }}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="text-primary-600 text-xl font-bold" suppressHydrationWarning>
                          {stats.name}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compare Button */}
                  <div className="flex h-[100px] items-center justify-center border-b border-neutral-200 bg-white px-4 py-4">
                    <Button
                      href={stats?.page_slug || "/"}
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
                      const value = (stats as any)[metric.key];
                      return (
                        <div
                          key={metric.label}
                          className={`flex min-h-[90px] flex-col items-center justify-center py-2 ${mIdx !== metrics.length - 1 ? "border-b border-neutral-200" : ""} ${metric.label === "Average price" ? "hidden md:flex" : ""}`}
                        >
                          {metric.type === "stars_score" && (
                            <div
                              className="flex flex-col items-center gap-1"
                              suppressHydrationWarning
                            >
                              <div className="flex items-center gap-2">
                                <span className="headingXS">{Number(value).toFixed(1)}</span>
                                <span className="text-[12px] text-[#FF9529]">
                                  {"★".repeat(Math.round(Number(value)))}
                                  {"☆".repeat(5 - Math.round(Number(value)))}
                                </span>
                              </div>
                              <span
                                className="paragraphXXS cursor-pointer text-blue-600 underline transition-colors hover:text-blue-700"
                                suppressHydrationWarning
                              >
                                {mounted ? `${stats.total_reviews.toLocaleString()} reviews` : ""}
                              </span>
                            </div>
                          )}

                          {metric.type === "price" && (
                            <div className="flex items-baseline" suppressHydrationWarning>
                              <span className="headingXS">${Math.round(Number(value) || 65)}</span>
                              <span className="paragraphXS">/mo</span>
                            </div>
                          )}

                          {metric.type === "star_ratio" && (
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
      {/* Hidden data script for hydration recovery */}
      <script
        id={`carriers-data-${blok._uid}`}
        type="application/json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(carriersData) }}
      />
    </div>
  );
}
