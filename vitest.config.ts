import path from "node:path";
import { defineConfig } from "vitest/config";

const src = path.resolve(import.meta.dirname, "src");
const doubles = path.resolve(import.meta.dirname, "tests/doubles");

export default defineConfig({
  resolve: {
    alias: {
      // Next.js server APIs only work inside a running Next.js server: use test doubles.
      "next/cache": path.join(doubles, "next-cache.ts"),
      "next/headers": path.join(doubles, "next-headers.ts"),
      "server-only": path.join(doubles, "empty.ts"),
      "@payload-config": path.join(src, "payload/payload.config.ts"),
      "@": src,
    },
  },
  test: {
    environment: "node",
    setupFiles: ["tests/setup/env.ts"],
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.{ts,tsx}"] },
      },
      {
        // Real Payload against a fresh Postgres database built from the committed migrations.
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/globalSetup.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
