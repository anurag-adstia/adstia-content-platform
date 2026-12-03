"use client";

import { useState, useTransition, useMemo, useEffect } from "react";
import { storyblokEditable } from "@storyblok/react/rsc";
import Button from "@/components/ui/Button";
import { CarrierStats, Review } from "@/lib/db_queries";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { ArrowRight, ChevronUp, VerifiedBadge, ProIcon, ConIcon } from "@/icons";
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

interface CarrierCardItemProps {
  blok: any;
  initialStats: CarrierStats | null;
  initialReviews: Review[];
  initialTotalReviews?: number;
  productType?: string;
  isCarrierPage?: boolean;
}



export default function CarrierCardItem({
  blok,
  initialStats,
  initialReviews,
  initialTotalReviews,
  productType,
  isCarrierPage,
}: CarrierCardItemProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"reviews" | "advice">("reviews");
  const [isExpanded, setIsExpanded] = useState(!!blok.cardExpanded);
  const [stats, setStats] = useState<CarrierStats | null>(initialStats);
  const [allReviews, setAllReviews] = useState<Review[]>(initialReviews || []);
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();
  const carrierCardSmallReferenceData = blok.carrierReference?.[0];
  const widgetContentData = carrierCardSmallReferenceData?.content?.widgetContent?.[0];

  const carrierSlug = blok.carrier_config?.carrier;
  const logoFile = blok.carrierLogo?.filename;

  // Process Best For Tags from Storyblok
  const bestForTags = useMemo(() => {
    const raw = blok.bestForTags?.[0]?.item;
    if (!raw) return ["Bundling discounts", "Minimum coverage", "Safe drivers"];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [blok.bestForTags]);

  // Process Pros/Cons from Storyblok
  const pros = useMemo(() => {
    const raw = blok.prosCons?.[0]?.pros?.[0]?.item;
    if (!raw) return [];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [blok.prosCons]);

  const cons = useMemo(() => {
    const raw = blok.prosCons?.[0]?.cons?.[0]?.item;
    if (!raw) return [];
    return raw
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [blok.prosCons]);

  const prosTitle = blok.prosCons?.[0]?.prosTitle || "Pros";
  const consTitle = blok.prosCons?.[0]?.consTitle || "Cons";

  // Sliced reviews for the current page
  const visibleReviews = useMemo(() => {
    const start = (page - 1) * 3;
    return (allReviews || []).slice(start, start + 3);
  }, [allReviews, page]);

  // Handle initial mount to avoid hydration mismatch and trigger fallback fetch if needed
  useEffect(() => {
    setMounted(true);
    if (!stats && carrierSlug) {
      const fetchData = async () => {
        try {
          const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";
          const reviewParams = new URLSearchParams({
            page_url: carrierSlug,
            vertical: blok.carrier_config?.vertical || "",
          });
          const statsParams = new URLSearchParams({ page_slug: carrierSlug });

          const [reviewsRes, statsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/reviews?${reviewParams.toString()}`),
            fetch(`${API_BASE_URL}/api/carriers/stats?${statsParams.toString()}`),
          ]);

          if (statsRes.ok) {
            const data = await statsRes.json();
            if (data.stats) setStats(data.stats);
          }
          if (reviewsRes.ok) {
            const data = await reviewsRes.json();
            if (data.reviews) setAllReviews(data.reviews);
          }
        } catch (error) {
          console.error("[CarrierCardItem] Failed to fetch initial carrier data:", error);
        }
      };
      fetchData();
    }
  }, [stats, carrierSlug]);

  const totalPages = useMemo(() => {
    if (!allReviews || allReviews.length === 0) return 0;
    return Math.ceil(allReviews.length / 3);
  }, [allReviews]);

  if (!stats) {
    if (mounted) {
      return (
        <div
          {...storyblokEditable(blok)}
          className="border-neutrals-100 flex min-h-10 flex-col items-center justify-center rounded-4xl border bg-white p-12 shadow-sm"
        >
          <div className="border-primary-100 border-t-primary-500 mb-4 h-12 w-12 animate-spin rounded-full border-4" />
          <p className="text-neutrals-500 text-sm font-medium">
            Loading data for <strong>{carrierSlug || "carrier"}</strong>...
          </p>
        </div>
      );
    }
    // During hydration/SSR if stats are missing, show a neutral div to prevent mismatch
    return <div {...storyblokEditable(blok)} className="min-h-10" />;
  }

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;

    setPage(newPage);

    // Smooth scroll to top of reviews section
    const reviewsSection = document.getElementById(`reviews-${blok._uid}`);
    if (reviewsSection) {
      reviewsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const ratings = [
    { label: "Coverage options", score: Number(stats.avg_coverage_options), industry: 3.2 },
    { label: "Customer service", score: Number(stats.avg_customer_service), industry: 3.6 },
    { label: "Discounts", score: Number(stats.avg_discount_availability), industry: 3.6 },
  ];

  return (
    <div
      {...storyblokEditable(blok)}
      suppressHydrationWarning
      className="relative mx-auto mb-8 max-w-6xl rounded-4xl bg-white px-4 py-6 font-sans shadow-sm md:py-4"
    >
      {/* Top Bar: Logo and Main CTA */}
      <div className="md:border-neutrals-200 flex flex-col items-center justify-between gap-4 pb-4 md:flex-row md:border-b" data-section="detailedCarrierCardItem">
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
              <div className="bg-primary-100 text-primary-700 flex h-12 w-12 items-center justify-center rounded-xl text-xl">
                {stats.name?.charAt(0)}
              </div>
              <h2 className="text-neutrals-900 text-2xl tracking-tight">{stats.name}</h2>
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
            <ArrowRight />
          </Button>
        </div>
      </div>

      {/* Quick Stats Banner - Dotted Border Architecture */}
      <div className="relative my-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <table className="w-full">
            <tbody className="border-neutrals-200 grid grid-cols-2  rounded-[14px] border md:grid-cols-4 md:rounded-none md:border-0">
              <tr className="border-neutrals-200 flex flex-col items-center justify-center gap-2 border-r border-b py-4 md:border-b-0 md:py-0">
                <th className="text-[10px] uppercase">User Reviews</th>
                <td suppressHydrationWarning>
                  <div className="flex items-center gap-1">
                    <span className="paragraph-bold text-neutrals-900 leading-none">
                      {Number(stats.avg_experience_rating).toFixed(1)}
                    </span>
                    <div className="flex flex-col items-start gap-0.5 leading-none">
                      <span className="flex text-[12px] text-[#FACC15]">★★★★★</span>
                      <a
                        href={`#reviews-${blok._uid}`}
                        className="text-[11px] text-[#006FEC] underline decoration-dotted decoration-2 underline-offset-4 transition-colors hover:text-blue-700"
                      >
                        {mounted ? stats.total_reviews.toLocaleString() : stats.total_reviews}{" "}
                        reviews
                      </a>
                    </div>
                  </div>
                </td>
              </tr>
              <tr className="border-neutrals-200 flex flex-col items-center justify-center gap-1 border-b py-4 md:ml-3 md:border-r md:border-b-0 md:py-0">
                <th className="flex items-center gap-1 text-[10px] uppercase">
                  IQ Score{" "}
                  <span className="border-neutrals-500 flex max-h-2 min-h-2 max-w-2 min-w-2 items-center justify-center rounded-full border text-[9px] font-bold">
                    i
                  </span>
                </th>
                <td>
                  <span className="paragraph-bold">8.5</span>
                  <span className="outOfScore paragraphXS">/10</span>
                </td>
              </tr>
              <tr className="border-neutrals-200 flex flex-col items-center justify-center gap-1 border-r py-4 md:ml-3 md:py-0">
                <th className="flex items-center gap-1 text-[10px] uppercase">
                  Liability Only{" "}
                  <span className="border-neutrals-500 flex max-h-2 min-h-2 max-w-2 min-w-2 items-center justify-center rounded-full border text-[9px] font-bold">
                    i
                  </span>
                </th>
                <td suppressHydrationWarning>
                  <span className="paragraph-bold">
                    $
                    {stats.avg_liability_price
                      ? Math.round(Number(stats.avg_liability_price))
                      : "225"}
                  </span>
                  <span className="outOfScore paragraphXS">/monthly</span>
                </td>
              </tr>
              <tr className="flex flex-col items-center justify-center gap-1 py-4 md:ml-3 md:py-0">
                <th className="flex items-center gap-1 text-[10px] uppercase">
                  Full Coverage{" "}
                  <span className="border-neutrals-300 flex max-h-2 min-h-2 max-w-2 min-w-2 items-center justify-center rounded-full border text-[9px] font-bold">
                    i
                  </span>
                </th>
                <td suppressHydrationWarning>
                  <span className="paragraph-bold">
                    $
                    {stats.avg_full_coverage_price
                      ? Math.round(Number(stats.avg_full_coverage_price))
                      : "185"}
                  </span>
                  <span className="outOfScore paragraphXS">/monthly</span>
                </td>
              </tr>
            </tbody>
          </table>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="border-primary-500 text-primary-500 paragraphMD-bold hover:bg-primary-50 flex min-w-[200px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-4xl border-2 bg-white p-4 transition-all active:scale-95"
          >
            {isExpanded ? "Hide Details" : "Show Details"}
            <div className={`transition-transform duration-500 ${isExpanded ? "rotate-180" : ""}`}>
              <ChevronUp />
            </div>
          </button>
        </div>
      </div>

      {/* Collapsible Content */}
      <div
        className={`flex flex-col gap-6 overflow-hidden transition-all duration-1000 ease-in-out ${isExpanded ? "md:bg-neutrals-100 max-h-[10000px] rounded-2xl opacity-100 md:p-6" : "pointer-events-none max-h-0 opacity-0"}`}
      >
        {/* Visual Content Block */}
        <div className="border-neutrals-100 flex flex-col gap-6 border">
          {/* Tabs Toggle Container */}
          <div className="flex w-full justify-center md:w-auto">
            <div className="border-neutrals-100 flex overflow-hidden rounded-full border bg-white p-1 shadow-sm">
              <button
                onClick={() => setActiveTab("reviews")}
                className={`rounded-full px-4 py-2.5 text-base transition-all duration-300 ${activeTab === "reviews" ? "bg-[#006FEC] text-white shadow-md shadow-blue-200" : "text-neutrals-500 cursor-pointer"}`}
              >
                Drivers Reviews
              </button>
              <button
                onClick={() => setActiveTab("advice")}
                className={`rounded-full px-4 py-2.5 text-base transition-all duration-300 ${activeTab === "advice" ? "bg-[#006FEC] text-white shadow-md shadow-blue-200" : "text-neutrals-500 cursor-pointer"}`}
              >
                Our Advice
              </button>
            </div>
          </div>
          {/* Tab Content Box */}
          <div className="flex flex-col gap-6 md:gap-4">
            {activeTab === "reviews" ? (
              <>
                <div className="flex flex-col gap-2 md:flex-row">
                  <div className="leftContent md:bg-neutrals-50 md:border-neutrals-200 flex flex-col gap-4 md:flex-none md:rounded-2xl md:border md:p-4 lg:w-[400px]">
                    <div className="flex items-center gap-4">
                      <div className="block flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-[8px] border border-[#CCFBF1] bg-[#E7F6F2] p-4 font-bold text-[#134E4A] shadow-inner">
                        <span className="text-3xl leading-none">
                          {Number(stats.avg_experience_rating).toFixed(1)}
                        </span>
                      </div>
                      <div>
                        <h4 className="paragraph-bold text-neutrals-900 mb-1 leading-tight tracking-tight">
                          A solid option
                        </h4>
                        <p className="paragraphSM text-neutrals-400 max-w-xs leading-relaxed font-bold">
                          Based on {stats.total_reviews.toLocaleString()} verified guest reviews and
                          ratings
                        </p>
                      </div>
                    </div>

                    <div className="relative">
                      {/* Background Grid Lines */}
                      <div className="pointer-events-none absolute inset-0 flex justify-between pr-10 pb-8 pl-28">
                        {[0, 1, 2, 3, 4, 5].map((val) => (
                          <div
                            key={val}
                            className="border-neutrals-200 h-full border-l transition-all"
                          />
                        ))}
                      </div>

                      <div className="relative z-10 space-y-6 pb-8">
                        {ratings.map((r, i) => (
                          <div key={i} className="group flex items-center gap-4">
                            {/* Category Label */}
                            <div className="w-24 text-right">
                              <span className="text-[12px] tracking-tight">{r.label}</span>
                            </div>

                            {/* Dual Bars Container */}
                            <div className="relative flex-1 space-y-1.5">
                              {/* Carrier Score Bar */}
                              <div className="flex items-center gap-3">
                                <div className="flex h-5 flex-1 items-center overflow-hidden rounded-r-md bg-transparent">
                                  <div
                                    className="h-full rounded-r-md bg-[#BFDBFE] shadow-sm transition-all duration-1000 ease-out"
                                    style={{ width: `${(r.score / 5) * 100}%` }}
                                  />
                                  <span className="paragraphSM-bold ml-2 font-black">
                                    {r.score?.toFixed(1) || "0.0"}
                                  </span>
                                </div>
                              </div>

                              {/* Industry Average Bar */}
                              <div className="flex items-center gap-3">
                                <div className="flex h-5 flex-1 items-center overflow-hidden rounded-r-md bg-transparent">
                                  <div
                                    className="h-full rounded-r-md bg-[#006FEC] shadow-sm transition-all duration-1000 ease-out"
                                    style={{ width: `${(r.industry / 5) * 100}%` }}
                                  />
                                  <span className="paragraphSM-bold ml-2 font-black">
                                    {r.industry.toFixed(1)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* X-axis labels */}
                      <div className="text-neutrals-400 mt-2 flex justify-between pr-10 pl-36 text-[9px] tracking-tight">
                        <span className="-ml-2">0.0</span>
                        <span className="-ml-2">1.0</span>
                        <span className="-ml-2">2.0</span>
                        <span className="-ml-2">3.0</span>
                        <span className="-ml-2">4.0</span>
                        <span className="-ml-3">5.0</span>
                      </div>
                    </div>

                    <div className="paragraphXS mx-auto flex flex-wrap items-center justify-center gap-8 pb-4 tracking-widest capitalize">
                      <div className="flex items-center gap-3">
                        <span className="h-4 w-4 rounded-full bg-[#BFDBFE] shadow-sm"></span>
                        {stats.name}'s Score
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-4 w-4 rounded-full bg-[#006FEC] shadow-sm"></span>
                        Industry Average
                      </div>
                    </div>
                  </div>
                  <div className="rightContent md:bg-neutrals-50 md:border-neutrals-200 flex-1 md:rounded-2xl md:border md:p-4">
                    <div className="flex flex-col gap-4">
                      <h4 className="paragraphMD-bold noMargin">
                        How drivers feel about {stats.name}
                      </h4>
                      <p className="paragraphSM text-neutrals-600 noMargin relative z-10 leading-[1.7] font-bold tracking-tight italic">
                        {widgetContentData?.howDriverFeelContent}
                      </p>

                      <div className="flex items-start gap-5">
                        <span className="mt-0.5 text-2xl">✨</span>
                        <p className="paragraphSM leading-relaxed font-bold tracking-widest text-[#0369A1]">
                          AI-generated from the text of verified reviews collected by experts
                        </p>
                      </div>

                      <div>
                        <span className="paragraphMD-bold mb-2 block">Best For</span>
                        <div className="flex flex-wrap gap-2.5">
                          {bestForTags.map((tag: string) => (
                            <span
                              key={tag}
                              className="paragraphXS-bold rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-[#044120] shadow-sm transition-transform hover:scale-105"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Reviews List Subsection */}
                <div className="flex flex-col gap-4">
                  <div id={`reviews-${blok._uid}`} className="flex items-center justify-between">
                    <h4 className="paragraphMD-bold noMargin mb-0">
                      Reviews ({(initialTotalReviews ?? stats.total_reviews).toLocaleString()})
                    </h4>
                    <a
                      href={`${stats?.page_slug || carrierSlug || ""}`}
                      className="paragraphXS-bold text-base text-[#006FEC] underline decoration-[#006FEC]/20 decoration-4 underline-offset-8 transition-all hover:decoration-[#006FEC]"
                    >
                      See all {stats.name} reviews
                    </a>
                  </div>

                  <div className="grid grid-cols-1 gap-8 opacity-100">
                    {visibleReviews.map((review: Review, i: number) => (
                      <div
                        key={review.id || i}
                        className="border-neutrals-200 group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm"
                      >
                        <div className="border-neutrals-200 mb-2 flex flex-col flex-wrap gap-2 border-b">
                          <div className="flex items-center gap-4">
                            <div className="flex flex-row items-center gap-2">
                              <span className="paragraphMD-bold">{review.author_name}</span>
                              {review.is_verified_purchase && (
                                <span className="paragraphXS text-primary-500 flex items-center gap-1.5 tracking-widest capitalize">
                                  <span className="rounded-fullflex items-center justify-center text-[8px]">
                                    <VerifiedBadge />
                                  </span>{" "}
                                  Verified Review
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mb-2 flex flex-row items-center gap-2">
                            <h5 className="paragraphSM-bold noMargin tracking-tight capitalize">
                              {review.title}
                            </h5>
                            <div className="flex gap-1 text-lg text-[#FF9529]">
                              {"★".repeat(review.score_overall)}
                              {"☆".repeat(5 - review.score_overall)}
                            </div>
                          </div>
                        </div>
                        <p className="paragraphSM mb-4">{review.body}</p>
                        <div className="text-neutrals-400 text-[12px] tracking-[-0.24px] capitalize italic">
                          <span>
                            Reviewed in {review.state_code || "USA"} on{" "}
                            {new Date(review.submitted_at).toLocaleDateString("en-US", {
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Highly Refined Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="mt-4 flex flex-col items-center justify-between gap-4 sm:flex-row">
                      <button
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page === 1}
                        className="border-primary-500 text-primary-500 paragraphMD-bold hover:bg-primary-50 flex w-full items-center justify-center gap-4 rounded-full border-2 bg-white px-3.5 py-2 tracking-widest capitalize transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-20 sm:w-auto md:min-w-[132px]"
                      >
                        <span className="text-xl">‹</span> Previous
                      </button>

                      <div className="flex w-full justify-center p-2">
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                          let pageNum = i + 1;
                          if (totalPages > 5) {
                            if (page > 3) pageNum = page - 2 + i;
                            if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                          }

                          return (
                            <button
                              key={i}
                              onClick={() => handlePageChange(pageNum)}
                              className={`h-8 w-8 rounded-full text-sm transition-all ${page === pageNum ? "bg-primary-100 text-primary-500 scale-110" : "text-neutrals-400 hover:text-neutrals-700 hover:bg-neutrals-50"}`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => handlePageChange(page + 1)}
                        disabled={page === totalPages}
                        className="bg-primary-500 paragraphMD-bold hover:bg-primary-600 flex w-full items-center justify-center gap-4 rounded-full px-3.5 py-2 tracking-widest text-white capitalize transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-20 sm:w-auto md:min-w-[132px]"
                      >
                        Next <span className="text-xl">›</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="md:col-span-12">
                <div className="flex flex-col gap-6">
                  {/* Pros/Cons Section */}
                  <div className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid overflow-hidden rounded-[14px] border md:grid-cols-2">
                    <div className="pros bg-secondary-50 p-[24px]">
                      <h4 className="paragraphMD-bold mb-4">{widgetContentData?.prosCons?.[0]?.prosTitle}</h4>
                      <ul className="space-y-3 pl-0">
                        {widgetContentData?.prosCons?.[0]?.pros?.map((pro: any, idx: number) => (
                          <li key={idx} className="flex items-start gap-3">
                            <ProIcon />
                            <span className="text-neutrals-600 text-sm leading-relaxed font-bold">
                              {pro?.item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="cons p-[24px]">
                      <h4 className="paragraphMD-bold mb-4">{widgetContentData?.prosCons?.[0]?.consTitle}</h4>
                      <ul className="space-y-3 pl-0">
                        {widgetContentData?.prosCons?.[0]?.cons?.map((con: any, idx: number) => (
                          <li key={idx} className="flex items-start gap-3">
                            <ConIcon />
                            <span className="text-neutrals-600 text-sm leading-relaxed font-bold">
                              {con?.item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Editorial Overview */}
                  <div className="bg-neutrals-50 border-neutrals-100 border-neutrals-200 flex h-full flex-col rounded-[14px] border p-4">
                    <h5 className="paragraphMD-bold mb-4 capitalize">Editorial Review</h5>
                    <div className="paragraphSM">
                      <RichTextRenderer content={widgetContentData?.editorialReview} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
