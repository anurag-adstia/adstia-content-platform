require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function updateCounts() {
  try {
    console.log("Updating all carrier_stats.total_reviews to 50...");
    const res = await pool.query(`
            UPDATE carrier_stats
            SET total_reviews = 50;
        `);
    console.log(`Successfully updated ${res.rowCount} rows.`);
  } catch (err) {
    console.error("Update failed:", err);
  } finally {
    await pool.end();
  }
}

updateCounts();
