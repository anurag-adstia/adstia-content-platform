import JsonLd from "@/components/ui/JsonLd";
import { fetchCarrierReviews, fetchCarrierStats } from "@/lib/carriers/api";
import { reviewsCardSchema } from "@/lib/carriers/schema";

import ReviewsCarrierCardItemClient from "./ReviewsCarrierCardItem";

interface ReviewsCarrierCardItemServerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
  blok: any;
}

/** Storyblok reviewsCarrierCardItem on the server: fetches the reviews and their JSON-LD. */
export default async function ReviewsCarrierCardItemServer({
  blok,
}: ReviewsCarrierCardItemServerProps) {
  const { carrier, vertical } = blok.carrier_config || {};
  if (!carrier) return null;

  // Stats give the carrier's real name for the JSON-LD.
  const [{ reviews, total }, stats] = await Promise.all([
    fetchCarrierReviews(carrier, vertical, blok.stateList),
    fetchCarrierStats(carrier),
  ]);
  const reviewsSchema = reviewsCardSchema(reviews, vertical || "auto", stats);

  return (
    <>
      {reviewsSchema && <JsonLd data={reviewsSchema} id={`reviews-schema-${carrier}`} />}
      <ReviewsCarrierCardItemClient blok={blok} initialReviews={reviews} initialTotal={total} />
    </>
  );
}
