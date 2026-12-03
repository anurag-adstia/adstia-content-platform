import path from "path";
import { fileURLToPath } from "url";
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import sharp from "sharp";

import { blocks } from "./blocks";
import { Authors } from "./collections/Authors";
import { CarrierPages } from "./collections/CarrierPages";
import { InsurancePages } from "./collections/InsurancePages";
import { LegalPages } from "./collections/LegalPages";
import { Media } from "./collections/Media";
import { Pages } from "./collections/Pages";
import { Users } from "./collections/Users";
import { defaultEditor } from "./fields/richText";
import { SiteNavigation } from "./globals/SiteNavigation";
import { SiteSchema } from "./globals/SiteSchema";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  // The CMS's own public URL, e.g. https://affordableplans.net. Leave empty in development so
  // Payload uses relative URLs. Do NOT use NEXT_PUBLIC_SERVER_URL here: that is the external
  // carrier data API, and Payload builds its CSRF allowlist from serverURL, so pointing it at
  // another origin makes every admin form request fail with 401 Unauthorized.
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL || "",
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: dirname,
    },
    meta: {
      titleSuffix: "- Affordable Plans CMS",
    },
  },
  // Content models ported from Storyblok. See docs/storyblok-to-payload.md for the mapping.
  collections: [Pages, InsurancePages, CarrierPages, LegalPages, Authors, Media, Users],
  globals: [SiteNavigation, SiteSchema],
  blocks,
  editor: defaultEditor,
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  // Payload gets its own database. DATABASE_URL is already used by the
  // carrier reviews/ratings queries (src/lib/db_queries.ts), so keep them apart.
  db: postgresAdapter({
    pool: {
      connectionString: process.env.PAYLOAD_DATABASE_URL || "",
    },
  }),
  sharp,
  plugins: [],
});
