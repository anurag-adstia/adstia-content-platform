import path from "path";
import { fileURLToPath } from "url";
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { s3Storage } from "@payloadcms/storage-s3";
import sharp from "sharp";

import { env, mediaStorage } from "../env";

import { blocks } from "./blocks";
import { Authors } from "./collections/Authors";
import { CarrierPages } from "./collections/CarrierPages";
import { InsurancePages } from "./collections/InsurancePages";
import { LegalPages } from "./collections/LegalPages";
import { Media } from "./collections/Media";
import { Pages } from "./collections/Pages";
import { PAGE_COLLECTION_SLUGS } from "./collections/slugs";
import { Users } from "./collections/Users";
import { defaultEditor } from "./fields/richText";
import { SiteNavigation } from "./globals/SiteNavigation";
import { SiteSchema } from "./globals/SiteSchema";
import { previewUrl } from "./utils/previewUrl";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
/** src/: admin component paths in the import map are resolved from here. */
const srcDir = path.resolve(dirname, "..");

export default buildConfig({
  // The CMS's own public URL, e.g. https://affordableplans.net. Leave empty in development so
  // Payload uses relative URLs. Do NOT use NEXT_PUBLIC_SERVER_URL here: that is the external
  // carrier data API, and Payload builds its CSRF allowlist from serverURL, so pointing it at
  // another origin makes every admin form request fail with 401 Unauthorized.
  serverURL: env.PAYLOAD_PUBLIC_SERVER_URL ?? "",
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: srcDir,
    },
    meta: {
      titleSuffix: "- Affordable Plans CMS",
    },
    dateFormat: "MMM d, yyyy h:mm a",
    // Storyblok-style visual editing: the real page renders next to the form and refreshes on
    // every (auto)save. See src/app/(frontend)/next/preview and LivePreviewListener.
    livePreview: {
      url: ({ data, req }) => previewUrl(data?.fullSlug, req),
      collections: [...PAGE_COLLECTION_SLUGS],
      openByDefault: true,
      breakpoints: [
        { label: "Mobile", name: "mobile", width: 375, height: 667 },
        { label: "Tablet", name: "tablet", width: 768, height: 1024 },
        { label: "Desktop", name: "desktop", width: 1440, height: 900 },
      ],
    },
  },
  // Content models ported from Storyblok. See docs/storyblok-to-payload.md for the mapping.
  // The order here is the order in the admin sidebar (grouped by admin.group).
  collections: [Pages, InsurancePages, CarrierPages, LegalPages, Authors, Media, Users],
  globals: [SiteNavigation, SiteSchema],
  blocks,
  editor: defaultEditor,
  secret: env.PAYLOAD_SECRET,
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  // Payload gets its own database. DATABASE_URL is already used by the
  // carrier reviews/ratings queries (src/lib/db_queries.ts), so keep them apart.
  db: postgresAdapter({
    pool: {
      connectionString: env.PAYLOAD_DATABASE_URL,
    },
    // Schema changes reach every non-dev database only through committed migrations:
    //   npm run migrate:create -- <name>   after changing collections, globals or blocks
    //   npm run migrate                    before a new build goes live
    // In local development Payload pushes schema changes directly for speed.
    migrationDir: path.resolve(dirname, "migrations"),
    push: env.NODE_ENV === "development",
  }),
  sharp,
  plugins: [
    // Media on Cloudflare R2 when the S3_* variables are set; local ./media otherwise.
    // alwaysInsertFields keeps the database schema identical either way, so one set of
    // migrations fits every environment. Files are served straight from the bucket's public
    // URL (media is public), not proxied through Payload.
    s3Storage({
      enabled: Boolean(mediaStorage),
      alwaysInsertFields: true,
      bucket: mediaStorage?.bucket ?? "",
      config: mediaStorage
        ? {
            endpoint: mediaStorage.endpoint,
            region: mediaStorage.region,
            credentials: {
              accessKeyId: mediaStorage.accessKeyId,
              secretAccessKey: mediaStorage.secretAccessKey,
            },
          }
        : {},
      collections: {
        media: {
          prefix: mediaStorage?.prefix ?? "payload-media",
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [mediaStorage?.publicUrl, prefix, filename].filter(Boolean).join("/"),
        },
      },
    }),
  ],
});
