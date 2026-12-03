require("dotenv").config();
const { fetchCarrierStats } = require("./src/lib/db_queries");

async function testFetch() {
  try {
    const stats = await fetchCarrierStats("geico", "OVERALL");
    console.log("Stats for Geico (OVERALL):");
    console.log("Total Reviews:", stats.total_reviews);
    if (stats.total_reviews === 50) {
      console.log("✅ Success: Review count is 50");
    } else {
      console.log("❌ Failure: Review count is", stats.total_reviews);
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

testFetch();
