import { z } from "zod";

/**
 * Server environment for the CMS, validated once at startup.
 *
 * Import `env` instead of reading `process.env` in CMS code (src/payload, src/cms, src/lib/payload).
 * A missing or malformed value stops the app at boot with a message naming the variable, instead
 * of failing later in a confusing way (as the serverURL bug did).
 *
 * Not marked "server-only": the Payload CLI (migrations, type generation) imports it outside
 * Next.js. Never import it from a client component.
 */

/** Treat "" as unset, so `KEY=` in .env files counts as missing. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const postgresUrl = z
  .string({ error: "is required" })
  .regex(/^postgres(ql)?:\/\//, "must be a postgres:// connection string");

const isLocalhost = (url: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

const serverSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** Set by Next.js: "phase-production-build" while `next build` runs. */
    NEXT_PHASE: optional(z.string()),
    /** Set to "true" by Netlify in its builds and functions. */
    NETLIFY: optional(z.string()),

    PAYLOAD_DATABASE_URL: postgresUrl,
    PAYLOAD_SECRET: z
      .string({ error: "is required (generate with: openssl rand -hex 32)" })
      .min(32, "must be at least 32 characters (generate with: openssl rand -hex 32)"),
    /** The site's own public origin, e.g. https://affordableplans.net. Unset in local dev. */
    PAYLOAD_PUBLIC_SERVER_URL: optional(
      z
        .url({ error: "must be a full URL like https://affordableplans.net" })
        .refine((url) => !url.endsWith("/"), "must not end with a slash")
    ),

    /** S3-compatible media storage (Cloudflare R2). All of these, or none for local disk. */
    S3_BUCKET: optional(z.string()),
    S3_ENDPOINT: optional(z.url()),
    S3_REGION: optional(z.string()),
    S3_ACCESS_KEY_ID: optional(z.string()),
    S3_SECRET_ACCESS_KEY: optional(z.string()),
    /** Folder inside the bucket for CMS uploads. */
    S3_PREFIX: optional(z.string()),
    /** Public base URL of the bucket (e.g. https://pub-….r2.dev); files are served from here. */
    S3_PUBLIC_URL: optional(z.url()),
  })
  .superRefine((env, ctx) => {
    const s3Keys = [
      "S3_BUCKET",
      "S3_ENDPOINT",
      "S3_ACCESS_KEY_ID",
      "S3_SECRET_ACCESS_KEY",
      "S3_PUBLIC_URL",
    ] as const;
    const set = s3Keys.filter((key) => env[key]);
    if (set.length > 0 && set.length < s3Keys.length) {
      for (const key of s3Keys.filter((k) => !env[k])) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: `is required when ${set.join(", ")} ${set.length === 1 ? "is" : "are"} set`,
        });
      }
    }
    // Needed by the running server only (live preview, CSRF checks): `next build` also runs with
    // NODE_ENV=production and loads every route, but nothing it outputs depends on the URL, so
    // the build does not need it. The server still refuses to start without it.
    const building = env.NEXT_PHASE === "phase-production-build";
    if (env.NODE_ENV === "production" && !building && !env.PAYLOAD_PUBLIC_SERVER_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["PAYLOAD_PUBLIC_SERVER_URL"],
        message: "is required in production (live preview and CSRF checks need it)",
      });
    }
    // A deploy is never meant to use this machine's values: a localhost database is unreachable
    // from Netlify and a localhost server URL makes the admin's CSRF checks reject every request.
    // Fail the build with a clear message instead of deploying a site that cannot work.
    if (env.NETLIFY === "true") {
      if (isLocalhost(env.PAYLOAD_DATABASE_URL)) {
        ctx.addIssue({
          code: "custom",
          path: ["PAYLOAD_DATABASE_URL"],
          message: "points to this machine; on Netlify use the hosted Payload database",
        });
      }
      if (!env.PAYLOAD_PUBLIC_SERVER_URL || isLocalhost(env.PAYLOAD_PUBLIC_SERVER_URL)) {
        ctx.addIssue({
          code: "custom",
          path: ["PAYLOAD_PUBLIC_SERVER_URL"],
          message:
            "must be the site's public URL on Netlify, e.g. https://affordableplans-payload.netlify.app",
        });
      }
    }
  });

export type ServerEnv = z.infer<typeof serverSchema>;

/** Validates an environment object. Exported for tests; app code uses `env`. */
export const parseServerEnv = (source: Record<string, string | undefined>): ServerEnv => {
  const result = serverSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")} ${issue.message}`
    );
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}\nSee .env.example.`);
  }
  return result.data;
};

export const env = parseServerEnv(process.env);

/** Media storage settings, or null to store uploads on local disk. */
export const mediaStorage = env.S3_BUCKET
  ? {
      bucket: env.S3_BUCKET,
      endpoint: env.S3_ENDPOINT!,
      region: env.S3_REGION ?? "auto",
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
      prefix: env.S3_PREFIX ?? "payload-media",
      publicUrl: env.S3_PUBLIC_URL!,
    }
  : null;
