"use client";

import { useState, useMemo, useEffect } from "react";
import { storyblokEditable } from "@storyblok/react/rsc";
import { Review } from "@/lib/db_queries";
import { VerifiedBadge } from "@/icons";

interface ReviewsCarrierCardItemProps {
  blok: any;
  initialReviews: Review[];
  initialTotal: number;
  productType?: string;
}

const REVIEWS_PER_PAGE = 5;

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

export default function ReviewsCarrierCardItem({
  blok,
  initialReviews,
  initialTotal,
  productType,
}: ReviewsCarrierCardItemProps) {
  const [mounted, setMounted] = useState(false);
  const [allReviews, setAllReviews] = useState<Review[]>(initialReviews || []);
  const [totalReviews, setTotalReviews] = useState(initialTotal || 0);
  const [page, setPage] = useState(1);
  const [isPending, setIsPending] = useState(false);

  const carrierSlug = blok.carrier_config?.carrier;
  const vertical = blok.carrier_config?.vertical;

  useEffect(() => {
    setMounted(true);

    // If reviews are missing (e.g. in client-side preview), fetch them
    if (allReviews.length === 0 && carrierSlug) {
      const fetchData = async () => {
        setIsPending(true);
        try {
          const params = new URLSearchParams({
            page_url: carrierSlug,
            vertical: vertical || "",
          });

          const stateList = blok.stateList;
          if (stateList) {
            params.append("state_code", stateList);
          }

          const response = await fetch(`${API_BASE_URL}/api/reviews?${params.toString()}`);

          if (response.ok) {
            const data = await response.json();
            if (data.reviews) setAllReviews(data.reviews);
            if (data.total) setTotalReviews(data.total);
          }
        } catch (error) {
          console.error("[ReviewsCarrierCardItem] Client fetch failed:", error);
        } finally {
          setIsPending(false);
        }
      };
      fetchData();
    }
  }, [carrierSlug, allReviews.length]);

  const visibleReviews = useMemo(() => {
    const start = (page - 1) * REVIEWS_PER_PAGE;
    return (allReviews || []).slice(start, start + REVIEWS_PER_PAGE);
  }, [allReviews, page]);

  const totalPages = useMemo(() => {
    if (!allReviews || allReviews.length === 0) return 0;
    return Math.ceil(allReviews.length / REVIEWS_PER_PAGE);
  }, [allReviews]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
    const reviewsSection = document.getElementById(`reviews-${blok._uid}`);
    if (reviewsSection) {
      reviewsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div {...storyblokEditable(blok)} suppressHydrationWarning className="mx-auto mb-8 w-full">
      <div className="flex flex-col gap-4">
        <div id={`reviews-${blok._uid}`} className="flex items-center justify-between">
          <h4 className="paragraphMD-bold noMargin" suppressHydrationWarning>
            Reviews (
            {mounted
              ? totalReviews.toLocaleString()
              : totalReviews}
            )
          </h4>
        </div>

        {isPending && allReviews.length === 0 ? (
          <div className="flex justify-center py-12">
            <div className="border-primary-100 border-t-primary-500 h-8 w-8 animate-spin rounded-full border-4" />
          </div>
        ) : (
          <div suppressHydrationWarning className="flex flex-col gap-4">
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
                        <span className="paragraphXS text-primary-500 flex items-center gap-1.5 font-bold tracking-widest capitalize">
                          <VerifiedBadge />
                          Verified Review
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mb-2 flex flex-row items-center gap-2">
                    <h5 className="paragraphSM-bold tracking-tight capitalize">{review.title}</h5>
                    <div className="flex gap-1 text-lg text-[#FF9529]">
                      {"★".repeat(review.score_overall)}
                      {"☆".repeat(5 - review.score_overall)}
                    </div>
                  </div>
                </div>
                <p className="paragraphSM mb-4">{review.body}</p>
                <div className="text-neutrals-400 text-[12px] tracking-tight capitalize italic">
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
        )}

        {totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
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
    </div>
  );
}
