require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkReviewsCount() {
  try {
    const res = await pool.query(`
            SELECT c.name, c.vertical, COUNT(r.id) as review_count
            FROM carriers c
            LEFT JOIN reviews r ON r.carrier_id = c.id
            GROUP BY c.name, c.vertical
            LIMIT 20
        `);
    console.table(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkReviewsCount();
