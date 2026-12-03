import ReviewsCarrierCardItemClient from "./ReviewsCarrierCardItem";
import { CarrierStats, Review } from "@/lib/db_queries";
import JsonLd from "../ui/JsonLd";
import getVerticalName from "@/utils/getVerticalName";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface ReviewsCarrierCardItemServerProps {
  blok: any;
  productType?: string;
}

const generateReviewsSchema = (reviews: Review[], vertical: string, stats: CarrierStats | null) => {
  if (!reviews || reviews.length === 0 || !stats?.name) return null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": getVerticalName(vertical),
    "brand": {
      "@type": "Brand",
      "name": stats.name,
    },
    "aggregateRating": (stats.total_reviews ?? 0) > 0 ? {
      "@type": "AggregateRating",
      "@id": stats.name,
      "ratingValue": Number(stats.avg_experience_rating || 0).toFixed(1),
      "bestRating": 5,
      "ratingCount": stats.total_reviews,
      "reviewCount": stats.total_reviews,
    } : undefined,
    "review": reviews.slice(0, 10).map((review: Review) => ({
      "@type": "Review",
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": review.score_overall,
      },
      ...(review.title ? { "name": review.title } : {}),
      "reviewBody": review.body,
      "author": {
        "@type": "Person",
        "name": review.author_name,
      },
      "dateCreated": review.submitted_at,
    })),
  };
};


export default async function ReviewsCarrierCardItemServer({
  blok,
  productType,
}: ReviewsCarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};
  const stateList: string | undefined = blok.stateList;

  if (!carrier) return null;

  // Fetch reviews and stats in parallel — stats needed for real carrier name
  let reviews: Review[] = [];
  let total = 0;
  let stats: CarrierStats | null = null;

  try {
    const reviewParams = new URLSearchParams({
      page_url: carrier,
      vertical: vertical || "",
    });
    if (stateList) {
      reviewParams.append("state_code", stateList);
    }
    const statsParams = new URLSearchParams({ page_slug: carrier });

    const [reviewsRes, statsRes] = await Promise.all([
      fetch(`${API_BASE_URL}/api/reviews?${reviewParams.toString()}`, {
        next: { revalidate: 3600 },
      }),
      fetch(`${API_BASE_URL}/api/carriers/stats?${statsParams.toString()}`, {
        next: { revalidate: 3600 },
      }),
    ]);

    if (reviewsRes.ok) {
      const data = await reviewsRes.json();
      reviews = data.reviews || [];
      total = data.total || 0;
    } else {
      console.error(`[ReviewsCarrierCardItemServer] API responded with ${reviewsRes.status} for carrier: ${carrier}`);
    }

    if (statsRes.ok) {
      const data = await statsRes.json();
      stats = data.stats || null;
    }
  } catch (error) {
    console.error("[ReviewsCarrierCardItemServer] Failed to fetch from neon_server:", error);
  }

  const reviewsSchema = generateReviewsSchema(reviews, vertical || "auto", stats);

  return (
    <>
      {reviewsSchema && (
        <JsonLd data={reviewsSchema} id={`reviews-schema-${carrier}`} />
      )}
      <ReviewsCarrierCardItemClient
        blok={blok}
        initialReviews={reviews}
        initialTotal={total}
        productType={productType}
      />
    </>
  );
}
