const { Pool } = require("pg");
require("dotenv").config();

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const res = await pool.query(
      "SELECT c.name, COUNT(s.id) as overall_records FROM carriers c LEFT JOIN carrier_stats s ON s.carrier_id = c.id AND s.state_code = 'OVERALL' GROUP BY c.name"
    );
    console.log("OVERALL records count per carrier:");
    res.rows.forEach((r) => console.log(` - ${r.name}: ${r.overall_records}`));

    const any_overall = await pool.query(
      "SELECT state_code, COUNT(*) FROM carrier_stats GROUP BY state_code LIMIT 10"
    );
    console.log("\nTop region codes in carrier_stats:", any_overall.rows);
  } catch (e) {
    console.error("DATABASE ERROR:", e);
  } finally {
    await pool.end();
  }
}
run();
