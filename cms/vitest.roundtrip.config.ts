import path from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * The studio's rich-text round-trip over a running CMS (docs/architecture/studio.md §8,
 * milestone 5): not part of `pnpm test`, because it needs content. Set CMS_URL, STUDIO_EMAIL
 * and STUDIO_PASSWORD.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'test/studio/doubles/empty.ts'),
    },
  },
  esbuild: { jsx: 'automatic' },
  test: { environment: 'node', include: ['test/studio/roundtrip/*.roundtrip.ts'] },
});
