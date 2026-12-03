export { };
const dotenv = require("dotenv");
const path = require("path");
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const pool = require("../src/lib/db").default;

async function checkGeico() {
  try {
    const res = await pool.query(
      "SELECT id, name, page_slug FROM carriers WHERE page_slug = 'geico'"
    );
    const all = await pool.query("SELECT name, page_slug FROM carriers LIMIT 10");
  } catch (err) {
  } finally {
    process.exit();
  }
}

checkGeico();
