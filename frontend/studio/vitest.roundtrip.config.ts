import { defineConfig } from 'vitest/config';

import base from './vitest.config';

/** The rich-text round-trip over a running CMS: not part of `pnpm test` (it needs content). */
export default defineConfig({
  ...base,
  test: { ...base.test, include: ['test/roundtrip/*.roundtrip.ts'] },
});
