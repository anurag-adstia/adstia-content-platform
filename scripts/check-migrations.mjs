#!/usr/bin/env node
/**
 * Fails when the Payload schema (collections, globals, blocks) has changed without a committed
 * migration. Runs `payload migrate:create --skip-empty`: if that writes a new migration file,
 * the schema and the migrations have drifted apart. The file is removed again either way.
 *
 * Usage: npm run migrate:check   (needs PAYLOAD_DATABASE_URL and PAYLOAD_SECRET)
 * Fix:   npm run migrate:create -- <describe-the-change>   and commit the generated files.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import path from "node:path";

const dir = path.resolve("src/payload/migrations");
const list = () => new Set(readdirSync(dir));

const before = list();
execFileSync("npx", ["payload", "migrate:create", "schema_drift_check", "--skip-empty"], {
  stdio: ["ignore", "ignore", "inherit"],
  env: { ...process.env, NODE_OPTIONS: "--no-deprecation" },
});
const created = [...list()].filter((file) => !before.has(file));

if (created.length === 0) {
  console.log("Migrations are up to date with the Payload schema.");
  process.exit(0);
}

for (const file of created) rmSync(path.join(dir, file));
// migrate:create also registers the new migration in index.ts; restore it.
execFileSync("git", ["checkout", "--", path.join(dir, "index.ts")]);

console.error(
  "The Payload schema changed but no migration was committed.\n" +
    "Run: npm run migrate:create -- <describe-the-change>\n" +
    "and commit the files it creates in src/payload/migrations/."
);
process.exit(1);
