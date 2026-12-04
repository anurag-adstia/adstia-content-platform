import type { CarrierStats, Review } from "@/lib/db_queries";
import { proxyImage } from "@/utils/proxyImage";
import getVerticalName from "@/utils/getVerticalName";

/**
 * Schema.org Product data (JSON-LD) for the carrier cards, so search engines can show the
 * carrier's rating. Built on the server from the carrier API data and the card content.
 */

/**
 * Structured data needs absolute image URLs. Logos from Payload media (local disk) and the
 * image proxy are site paths, so they get the site's origin when it is known.
 */
export const absoluteImageUrl = (url: string, origin = process.env.PAYLOAD_PUBLIC_SERVER_URL) =>
  url.startsWith("/") && !url.startsWith("//") && origin
    ? `${origin.replace(/\/$/, "")}${url}`
    : url;

/** Editorial pros or cons (an empty item has no name, as before). */
type Notes = (string | null | undefined)[];

const reviewData = (review: Review) => ({
  "@type": "Review",
  reviewRating: {
    "@type": "Rating",
    ratingValue: review.score_overall,
  },
  ...(review.title ? { name: review.title } : {}),
  reviewBody: review.body,
  author: {
    "@type": "Person",
    name: review.author_name,
  },
  dateCreated: review.submitted_at,
});

const notesReview = (key: "negativeNotes" | "positiveNotes", items: Notes, author: string) => ({
  "@type": "Review",
  [key]: {
    "@type": "ItemList",
    itemListElement: items.map((name, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: name ?? undefined,
    })),
  },
  author: {
    "@type": "Person",
    name: author,
  },
});

/** Detailed card: rating, the first five reviews, and the editorial pros and cons. */
export function detailedCardSchema({
  reviews,
  vertical,
  stats,
  description,
  logoUrl,
  pros,
  cons,
}: {
  reviews: Review[];
  vertical: string;
  stats: CarrierStats | null;
  /** The carrier page's meta description. */
  description?: string | null;
  /** The card's logo, else the carrier API's. */
  logoUrl?: string | null;
  pros: Notes;
  cons: Notes;
}) {
  if (!stats?.name || reviews.length === 0) return null;

  const editorName = "Editorial Team";
  const review: object[] = reviews.slice(0, 5).map(reviewData);
  if (cons.length > 0) review.push(notesReview("negativeNotes", cons, editorName));
  if (pros.length > 0) review.push(notesReview("positiveNotes", pros, editorName));

  const logo = logoUrl || stats.logo_url || undefined;
  const price = stats.avg_liability_price
    ? Math.round(Number(stats.avg_liability_price))
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: getVerticalName(vertical),
    description: description ?? undefined,
    brand: stats.name,
    ...(logo ? { image: absoluteImageUrl(proxyImage(logo)) } : {}),
    aggregateRating:
      (stats.total_reviews ?? 0) > 0
        ? {
            "@type": "AggregateRating",
            "@id": stats.page_slug,
            ratingValue: Number(stats.avg_experience_rating || 0).toFixed(1),
            bestRating: 5,
            ratingCount: stats.total_reviews,
            reviewCount: stats.total_reviews,
          }
        : undefined,
    review,
    ...(price
      ? {
          offers: {
            "@type": "Offer",
            price,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  };
}

/**
 * Short card: the rating only. Emitted only with at least one review, since Google requires an
 * aggregateRating for Product rich results.
 */
export function shortCardSchema(vertical: string, stats: CarrierStats | null) {
  if (!stats || !stats.name || (stats.total_reviews ?? 0) === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: getVerticalName(vertical),
    brand: {
      "@type": "Brand",
      name: stats.name,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: Number(stats.avg_experience_rating || 0).toFixed(1),
      bestRating: 5,
      reviewCount: stats.total_reviews,
    },
  };
}

/** Reviews card: rating and the first ten reviews. */
export function reviewsCardSchema(reviews: Review[], vertical: string, stats: CarrierStats | null) {
  if (!reviews || reviews.length === 0 || !stats?.name) return null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: getVerticalName(vertical),
    brand: {
      "@type": "Brand",
      name: stats.name,
    },
    aggregateRating:
      (stats.total_reviews ?? 0) > 0
        ? {
            "@type": "AggregateRating",
            "@id": stats.name,
            ratingValue: Number(stats.avg_experience_rating || 0).toFixed(1),
            bestRating: 5,
            ratingCount: stats.total_reviews,
            reviewCount: stats.total_reviews,
          }
        : undefined,
    review: reviews.slice(0, 10).map(reviewData),
  };
}
