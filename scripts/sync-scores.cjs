require("dotenv").config();
const { Pool } = require("pg");
const StoryblokClient = require("storyblok-js-client").default || require("storyblok-js-client");

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const Storyblok = new StoryblokClient({
  oauthToken: process.env.STORYBLOK_OAUTH_TOKEN,
});

const SPACE_ID = process.env.STORYBLOK_SPACE_ID;
require("dotenv").config(); // Ensure this is at the absolute top

console.log("---- DEBUGGING ----");
console.log("DB URL exists?", !!process.env.DATABASE_URL);
console.log("Token exists?", !!process.env.STORYBLOK_OAUTH_TOKEN);
console.log("Space ID?", process.env.STORYBLOK_SPACE_ID);
// Do not log the actual full URL to keep secrets safe, but check the start:
if (process.env.DATABASE_URL) {
  console.log("DB Host starts with:", process.env.DATABASE_URL.split("@")[1]);
}
console.log("-------------------");

async function syncCarrierStats() {
  console.log("🚀 Starting sync...");

  try {
    // 2. Get all carriers from Neon DB that have a Storyblok slug
    const carriersRes = await db.query(
      "SELECT id, name, page_slug FROM carriers WHERE page_slug IS NOT NULL"
    );

    for (const carrier of carriersRes.rows) {
      console.log(`\nProcessing: ${carrier.name} (${carrier.page_slug})...`);

      // 3. The "Magic Query" - Get the exact JSON payload for Storyblok
      const statsRes = await db.query(
        `
        SELECT jsonb_object_agg(
            state_code, 
            jsonb_build_object(
                'experience_rating', avg_experience_rating,
                'claims_handling', avg_claims_handling,
                'coverage_options', avg_coverage_options,
                'customer_service', avg_customer_service,
                'discount_availability', avg_discount_availability,
                'policy_flexibility', avg_policy_flexibility,
                'policy_transparency', avg_policy_transparency,
                'value_for_money', avg_value_for_money,
                'num_responses', total_reviews
            )
        ) as payload
        FROM carrier_stats
        WHERE carrier_id = $1
      `,
        [carrier.id]
      );

      const payload = statsRes.rows[0].payload;

      if (!payload) {
        console.log(`⚠️ No stats found for ${carrier.name}. Skipping.`);
        continue;
      }

      // 4. Find the Story in Storyblok by slug
      // We look for stories inside the "insurance-companies" folder (adjust if yours is different)
      const sbRes = await Storyblok.get(`spaces/${SPACE_ID}/stories`, {
        with_slug: `insurance-companies/${carrier.page_slug}`,
        version: "draft",
        // OR just use: with_slug: carrier.page_slug if they are at root
      });

      if (sbRes.data.stories.length === 0) {
        console.error(`❌ Could not find story in Storyblok for slug: ${carrier.page_slug}`);
        continue;
      }

      const story = sbRes.data.stories[0];

      // 5. Update the Story
      // We merge the new stats into the existing content
      const updatedContent = {
        ...story.content,
        aggregatedScores: payload, // This updates your custom plugin field
      };

      await Storyblok.put(`spaces/${SPACE_ID}/stories/${story.id}`, {
        story: {
          content: updatedContent,
        },
        publish: 1, // Automatically publish the changes (Set to 0 to keep as draft)
      });

      console.log(`✅ Synced & Published: ${carrier.name}`);
    }
  } catch (err) {
    console.error("🔥 Sync Failed:", err);
  } finally {
    await db.end();
  }
}

syncCarrierStats();
