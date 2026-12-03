require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkCounts() {
  try {
    const res = await pool.query(`
            SELECT c.name, c.vertical, s.total_reviews, s.state_code
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            LIMIT 10
        `);
    console.table(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkCounts();
