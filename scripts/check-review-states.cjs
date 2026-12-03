require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkReviewStates() {
  try {
    const res = await pool.query(`
            SELECT c.name, r.state_code, COUNT(*) 
            FROM reviews r
            JOIN carriers c ON c.id = r.carrier_id
            WHERE c.name = 'State Farm'
            GROUP BY c.name, r.state_code
        `);
    console.table(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkReviewStates();
