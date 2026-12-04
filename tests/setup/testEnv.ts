import "dotenv/config";

/**
 * Test environment. Integration tests always use their own database, never the dev database:
 * TEST_DATABASE_URL if set (CI), otherwise the dev URL with the database name replaced.
 */
export const TEST_DB_NAME = "affordableplans_payload_test";

export const testDatabaseUrl = () => {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const devUrl = process.env.PAYLOAD_DATABASE_URL;
  if (!devUrl) {
    throw new Error("Set TEST_DATABASE_URL (or PAYLOAD_DATABASE_URL) to run integration tests.");
  }
  const url = new URL(devUrl);
  url.pathname = `/${TEST_DB_NAME}`;
  return url.toString();
};

export const applyTestEnv = () => {
  process.env.PAYLOAD_DATABASE_URL = testDatabaseUrl();
  process.env.PAYLOAD_SECRET ||= "test-secret-test-secret-test-secret-0000";
  // Tests run against local disk storage and relative URLs.
  for (const key of Object.keys(process.env)) if (key.startsWith("S3_")) delete process.env[key];
  delete process.env.PAYLOAD_PUBLIC_SERVER_URL;
};
