export {};
const dotenv = require("dotenv");
const path = require("path");
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const pool = require("../src/lib/db").default;

async function inspect() {
  try {
    console.log("Fetching tables...");
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log(
      "Tables:",
      tables.rows.map((r: any) => r.table_name)
    );

    for (const table of tables.rows) {
      console.log(`\nColumns for ${table.table_name}:`);
      const columns = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = '${table.table_name}'
      `);
      console.log(columns.rows.map((c: any) => `${c.column_name} (${c.data_type})`).join(", "));
    }
  } catch (err) {
    console.error("Inspection failed:", err);
  } finally {
    process.exit();
  }
}

inspect();
