require("dotenv").config();
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function verifyAggregation() {
  try {
    console.log('Checking records for "State Farm"...');
    const res = await pool.query(`
            SELECT state_code, total_reviews 
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            WHERE c.name = 'State Farm'
        `);
    console.table(res.rows);

    const sumRes = await pool.query(`
            SELECT SUM(s.total_reviews) as total
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            WHERE c.name = 'State Farm'
            AND state_code != 'OVERALL'
        `);
    console.log("Sum excluding OVERALL:", sumRes.rows[0].total);

    const overallRes = await pool.query(`
            SELECT COUNT(*) as count
            FROM carrier_stats s
            JOIN carriers c ON c.id = s.carrier_id
            WHERE c.name = 'State Farm' AND state_code = 'OVERALL'
        `);
    console.log("OVERALL records found:", overallRes.rows[0].count);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

verifyAggregation();
