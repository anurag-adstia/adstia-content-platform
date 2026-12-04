import { execFileSync } from "node:child_process";

import pg from "pg";

import { applyTestEnv, testDatabaseUrl } from "../setup/testEnv";

/** Recreates the test database and builds its schema from the committed migrations. */
export default async function setup() {
  applyTestEnv();
  const url = new URL(testDatabaseUrl());
  const dbName = url.pathname.slice(1);
  // This database is dropped on every run: refuse anything not clearly a test database.
  if (!/^[a-z0-9_]+_test$/.test(dbName)) {
    throw new Error(`Refusing to reset "${dbName}": the test database name must end in _test.`);
  }

  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await client.query(`CREATE DATABASE "${dbName}"`);
  await client.end();

  // Same command production runs before a deploy.
  execFileSync("npx", ["payload", "migrate"], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, NODE_ENV: "test", NODE_OPTIONS: "--no-deprecation" },
  });
}
