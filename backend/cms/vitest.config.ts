import path from 'node:path';
import { defineConfig } from 'vitest/config';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://adstia:adstia@127.0.0.1:5434/adstia_platform_test';

export default defineConfig({
  resolve: {
    alias: {
      '@payload-config': path.resolve(import.meta.dirname, 'src/payload.config.ts'),
      '@': path.resolve(import.meta.dirname, 'src'),
      // The studio's server modules import it; outside Next it only has to load.
      'server-only': path.resolve(import.meta.dirname, 'test/studio/doubles/empty.ts'),
    },
  },
  esbuild: { jsx: 'automatic' },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'test/studio/unit/**/*.test.{ts,tsx}'],
          exclude: ['src/**/*.int.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['src/**/*.int.test.ts'],
          globalSetup: ['./test/global-setup.ts'],
          fileParallelism: false,
          hookTimeout: 120_000,
          testTimeout: 60_000,
          env: {
            DATABASE_URL: TEST_DATABASE_URL,
            PAYLOAD_SECRET: 'integration-test-secret-at-least-32-characters',
            S3_BUCKET: '',
          },
        },
      },
    ],
  },
});
