import { CarrierStats, Review } from "@/lib/db_queries";
import CarrierCardItemClient from "./CarrierCardItem";
import getVerticalName from "@/utils/getVerticalName";
import JsonLd from "../ui/JsonLd";
import { proxyImage } from "@/utils/proxyImage";
import getPageDescription from "@/utils/getPageDescription";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface CarrierCardItemServerProps {
  blok: any;
  productType?: string;
  isCarrierPage?: boolean;
}

const generateProductSchema = (reviews: Review[], vertical: string, stats: CarrierStats | null, blok: any) => {
  if (!stats?.name || reviews.length === 0) return null;

  // Real user reviews
  const reviewData = reviews.slice(0, 5).map((review: Review) => ({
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
  }));

  // Editorial pros/cons from Storyblok blok data
  const widgetContentData = blok.carrierReference?.[0]?.content?.widgetContent?.[0];
  const prosRaw = widgetContentData?.prosCons?.[0]?.pros;
  const consRaw = widgetContentData?.prosCons?.[0]?.cons;
  const editorName = widgetContentData?.authorName || "Editorial Team";

  if (consRaw?.length > 0) {
    reviewData.push({
      "@type": "Review",
      "negativeNotes": {
        "@type": "ItemList",
        "itemListElement": consRaw.map((con: any, i: number) => ({
          "@type": "ListItem",
          "position": i + 1,
          "name": con?.item,
        })),
      },
      "author": {
        "@type": "Person",
        "name": editorName,
      },
    } as any);
  }

  if (prosRaw?.length > 0) {
    reviewData.push({
      "@type": "Review",
      "positiveNotes": {
        "@type": "ItemList",
        "itemListElement": prosRaw.map((pro: any, i: number) => ({
          "@type": "ListItem",
          "position": i + 1,
          "name": pro?.item,
        })),
      },
      "author": {
        "@type": "Person",
        "name": editorName,
      },
    } as any);
  }

  const logoUrl = blok.carrierLogo?.filename || stats.logo_url || undefined;
  const price = stats.avg_liability_price ? Math.round(Number(stats.avg_liability_price)) : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": getVerticalName(vertical),
    "description": getPageDescription(blok),
    "brand": stats.name,
    ...(logoUrl ? { "image": proxyImage(logoUrl) } : {}),
    "aggregateRating": (stats.total_reviews ?? 0) > 0 ? {
      "@type": "AggregateRating",
      "@id": stats.page_slug,
      "ratingValue": Number(stats.avg_experience_rating || 0).toFixed(1),
      "bestRating": 5,
      "ratingCount": stats.total_reviews,
      "reviewCount": stats.total_reviews,
    } : undefined,
    "review": reviewData,
    ...(price ? {
      "offers": {
        "@type": "Offer",
        "price": price,
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
      },
    } : {}),
  };
};


export default async function CarrierCardItemServer({
  blok,
  productType,
  isCarrierPage,
}: CarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};
  const stateList: string | undefined = blok.stateList;

  if (!carrier) return null;

  // Fetch stats and reviews from neon_server in parallel
  let stats: CarrierStats | null = null;
  let reviews: Review[] = [];
  let totalReviews = 0;

  try {
    const reviewParams = new URLSearchParams({
      page_url: carrier,
      vertical: vertical || "",
    });
    if (stateList) {
      reviewParams.append("state_code", stateList);
    }

    const statsParams = new URLSearchParams({
      page_slug: carrier,
    });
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
      totalReviews = data.total || 0;
    }

    if (statsRes.ok) {
      const data = await statsRes.json();
      stats = data.stats || null;
    }
  } catch (error) {
    console.error("[CarrierCardItemServer] Failed to fetch from neon_server:", error);
  }

  // Generate Product schema for SEO
  const productSchema = reviews.length > 0 ? generateProductSchema(reviews, vertical || "auto", stats, blok) : null;

  // Pass data to the Client Component
  return (
    <>
      {productSchema && (
        <JsonLd data={productSchema} id={`product-schema-${carrier}`} />
      )}
      <CarrierCardItemClient
        blok={blok}
        initialStats={stats}
        initialReviews={reviews}
        initialTotalReviews={totalReviews}
        productType={productType}
        isCarrierPage={isCarrierPage}
      />
    </>
  );
}
