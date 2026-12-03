"use client";

import { storyblokEditable, SbBlokData } from "@storyblok/react";

interface CarrierRatingsBlok extends SbBlokData {
  component: "carrierRatings";
  title?: string;
  region?: string; // e.g. "USA" or "ST"
}

export default function CarrierRatings({ blok, story }: { blok: CarrierRatingsBlok; story?: any }) {
  const scores = story?.content?.aggregatedScores;
  const region = blok.region || "USA";
  const regionScores = scores?.[region];

  if (!regionScores) {
    return (
      <div className="rounded-md border border-dashed border-gray-300 p-4 text-gray-500 italic">
        No ratings available for region: {region}
      </div>
    );
  }

  const ratings = [
    { label: "Experience Rating", value: regionScores.experience_rating },
    { label: "Claims Handling", value: regionScores.claims_handling },
    { label: "Coverage Options", value: regionScores.coverage_options },
    { label: "Customer Service", value: regionScores.customer_service },
    { label: "Discount Availability", value: regionScores.discount_availability },
    { label: "Policy Flexibility", value: regionScores.policy_flexibility },
    { label: "Policy Transparency", value: regionScores.policy_transparency },
    { label: "Value for Money", value: regionScores.value_for_money },
  ];

  return (
    <section
      {...storyblokEditable(blok)}
      className="mb-8 rounded-3xl bg-white p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.05)] md:p-8"
    >
      <h3 className="headingSM text-neutrals-900 mb-6">{blok.title || "Carrier Ratings"}</h3>

      <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
        {ratings.map((rating, index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="paragraphSM text-neutrals-600 font-medium">{rating.label}</span>
              <span className="paragraphSM-bold text-neutrals-900">
                {rating.value.toFixed(1)} / 5.0
              </span>
            </div>
            <div className="bg-neutrals-100 h-2 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${(rating.value / 5) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {regionScores.num_responses > 0 && (
        <p className="paragraphXS text-neutrals-400 mt-6 text-center italic">
          Based on {regionScores.num_responses} customer responses.
        </p>
      )}
    </section>
  );
}
