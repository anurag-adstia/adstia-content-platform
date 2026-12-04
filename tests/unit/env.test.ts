import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/env";

const valid = {
  PAYLOAD_DATABASE_URL: "postgres://u:p@localhost:5432/db",
  PAYLOAD_SECRET: "x".repeat(32),
};

const s3 = {
  S3_BUCKET: "media",
  S3_ENDPOINT: "https://account.r2.cloudflarestorage.com",
  S3_ACCESS_KEY_ID: "id",
  S3_SECRET_ACCESS_KEY: "secret",
  S3_PUBLIC_URL: "https://pub-123.r2.dev",
};

describe("parseServerEnv", () => {
  it("accepts a minimal development environment", () => {
    const env = parseServerEnv(valid);
    expect(env.NODE_ENV).toBe("development");
    expect(env.PAYLOAD_PUBLIC_SERVER_URL).toBeUndefined();
  });

  it("names every missing or invalid variable", () => {
    expect(() => parseServerEnv({ PAYLOAD_SECRET: "short" })).toThrowError(
      /PAYLOAD_DATABASE_URL is required[\s\S]*PAYLOAD_SECRET must be at least 32 characters/
    );
  });

  it("rejects a non-Postgres database URL", () => {
    expect(() => parseServerEnv({ ...valid, PAYLOAD_DATABASE_URL: "mysql://x" })).toThrowError(
      /postgres:\/\//
    );
  });

  it("treats empty strings as unset", () => {
    expect(
      parseServerEnv({ ...valid, PAYLOAD_PUBLIC_SERVER_URL: "" }).PAYLOAD_PUBLIC_SERVER_URL
    ).toBeUndefined();
  });

  it("rejects a server URL with a trailing slash", () => {
    expect(() =>
      parseServerEnv({ ...valid, PAYLOAD_PUBLIC_SERVER_URL: "https://affordableplans.net/" })
    ).toThrowError(/must not end with a slash/);
  });

  it("requires the public server URL in production", () => {
    expect(() => parseServerEnv({ ...valid, NODE_ENV: "production" })).toThrowError(
      /PAYLOAD_PUBLIC_SERVER_URL is required in production/
    );
  });

  it("does not require the public server URL while building (only the running server needs it)", () => {
    const env = parseServerEnv({
      ...valid,
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
    });
    expect(env.PAYLOAD_PUBLIC_SERVER_URL).toBeUndefined();
    expect(() =>
      parseServerEnv({ ...valid, NODE_ENV: "production", NEXT_PHASE: "phase-production-server" })
    ).toThrowError(/PAYLOAD_PUBLIC_SERVER_URL is required in production/);
  });

  it("refuses this machine's database and server URL on Netlify", () => {
    expect(() =>
      parseServerEnv({
        ...valid,
        NETLIFY: "true",
        NODE_ENV: "production",
        NEXT_PHASE: "phase-production-build",
        PAYLOAD_PUBLIC_SERVER_URL: "http://localhost:3000",
      })
    ).toThrowError(
      /PAYLOAD_DATABASE_URL points to this machine[\s\S]*PAYLOAD_PUBLIC_SERVER_URL must be the site's public URL/
    );
    expect(() =>
      parseServerEnv({
        ...valid,
        NETLIFY: "true",
        PAYLOAD_DATABASE_URL: "postgres://u:p@db.neon.tech/db",
      })
    ).toThrowError(/PAYLOAD_PUBLIC_SERVER_URL must be the site's public URL/);
    const env = parseServerEnv({
      ...valid,
      NETLIFY: "true",
      PAYLOAD_DATABASE_URL: "postgres://u:p@db.neon.tech/db",
      PAYLOAD_PUBLIC_SERVER_URL: "https://affordableplans-payload.netlify.app",
    });
    expect(env.NETLIFY).toBe("true");
  });

  it("accepts complete S3 settings", () => {
    expect(parseServerEnv({ ...valid, ...s3 }).S3_BUCKET).toBe("media");
  });

  it("rejects partial S3 settings, naming what is missing", () => {
    expect(() => parseServerEnv({ ...valid, S3_BUCKET: "media" })).toThrowError(
      /S3_ENDPOINT is required when S3_BUCKET is set/
    );
  });
});
