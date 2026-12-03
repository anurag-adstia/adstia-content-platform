const { Pool } = require("pg");
require("dotenv").config();

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const carrierSlug = "geico";
    const aggregateQuery = `
            SELECT 
                c.name, 
                c.logo_url,
                AVG(s.avg_experience_rating::numeric)::text as avg_experience_rating,
                AVG(s.avg_claims_handling::numeric)::text as avg_claims_handling,
                AVG(s.avg_coverage_options::numeric)::text as avg_coverage_options,
                AVG(s.avg_customer_service::numeric)::text as avg_customer_service,
                AVG(s.avg_discount_availability::numeric)::text as avg_discount_availability,
                AVG(s.avg_policy_flexibility::numeric)::text as avg_policy_flexibility,
                AVG(s.avg_policy_transparency::numeric)::text as avg_policy_transparency,
                AVG(s.avg_value_for_money::numeric)::text as avg_value_for_money,
                SUM(s.total_reviews)::integer as total_reviews,
                'OVERALL' as state_code
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            WHERE c.page_slug = $1
            GROUP BY c.name, c.logo_url
        `;

    const { rows } = await pool.query(aggregateQuery, [carrierSlug]);
    console.log("AGGREGATED STATS FOR GEICO:", rows);
  } catch (e) {
    console.error("DATABASE ERROR:", e);
  } finally {
    await pool.end();
  }
}
run();
