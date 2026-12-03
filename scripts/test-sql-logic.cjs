require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testQuery() {
  try {
    console.log("Testing aggregation query directly...");
    const res = await pool.query(`
            SELECT 
                c.name, 
                MAX(s.total_reviews)::integer as total_reviews,
                'OVERALL' as state_code
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            WHERE c.page_slug = 'geico'
            GROUP BY c.name
        `);
    console.table(res.rows);
    if (res.rows[0].total_reviews === 50) {
      console.log("✅ Success: Aggregated count is 50");
    } else {
      console.log("❌ Failure: Aggregated count is", res.rows[0].total_reviews);
    }
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

testQuery();
