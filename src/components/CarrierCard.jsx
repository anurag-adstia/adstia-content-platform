import { storyblokEditable } from "@storyblok/react/rsc"; // Note the /rsc import
import pool from "@/lib/db";
import proxyImage from "@/lib/proxyImage";

export default async function CarrierCard({ blok }) {
  // 1. Get the configuration from Storyblok
  // The plugin saved these values:
  const { carrier: carrierSlug, vertical } = blok;

  if (!carrierSlug) {
    return (
      <div className="border border-red-200 bg-red-50 p-4 text-red-700">
        Please select a carrier in Storyblok.
      </div>
    );
  }

  // 2. Fetch LIVE data from Neon DB
  // We join the stats table to get the scores for this specific carrier
  const query = `
    SELECT 
      c.name, 
      c.logo_url,
      s.avg_experience_rating,
      s.avg_claims_handling,
      s.total_reviews
    FROM carrier_stats s
    JOIN carriers c ON c.id = s.carrier_id
    WHERE c.page_slug = $1 
    AND s.state_code = 'OVERALL' 
  `;

  const { rows } = await pool.query(query, [carrierSlug]);
  const data = rows[0];

  // 3. Handle "Not Found" (e.g., New carrier with no reviews yet)
  if (!data) {
    return (
      <div {...storyblokEditable(blok)} className="card bg-gray-50 p-6">
        <h3 className="font-bold">Data Unavailable</h3>
        <p>No review data found for {carrierSlug}</p>
      </div>
    );
  }

  // 4. Render the UI
  return (
    <div
      {...storyblokEditable(blok)}
      className="carrier-card rounded-xl border bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex items-start justify-between">
        <div>
          <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
            {vertical || "Insurance"}
          </span>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">{data.name}</h2>
          <p className="text-sm text-gray-600">{data.total_reviews} verified reviews</p>
        </div>
        {data.logo_url && (
          <img src={proxyImage(data.logo_url)} alt={data.name} className="h-12 w-auto object-contain" />
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        {/* Overall Score Big Badge */}
        <div className="col-span-2 flex items-center justify-between rounded-lg bg-blue-50 p-4">
          <span className="font-semibold text-blue-900">Overall Score</span>
          <div className="flex items-baseline">
            <span className="text-3xl font-black text-blue-600">{data.avg_experience_rating}</span>
            <span className="ml-1 text-sm text-blue-400">/ 5.0</span>
          </div>
        </div>

        {/* Sub Scores */}
        <div className="rounded-lg border p-3">
          <span className="block text-xs text-gray-500">Claims Handling</span>
          <span className="text-lg font-bold">{data.avg_claims_handling}</span>
        </div>

        {/* You can calculate a custom score here or pull more columns */}
        <div className="rounded-lg border p-3">
          <span className="block text-xs text-gray-500">Customer Service</span>
          <span className="text-lg font-bold">{data.avg_customer_service || "-"}</span>
        </div>
      </div>
    </div>
  );
}
