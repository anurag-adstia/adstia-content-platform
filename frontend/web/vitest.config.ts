import path from 'node:path';

import { defineConfig } from 'vitest/config';

const src = path.resolve(import.meta.dirname, 'src');
const doubles = path.resolve(import.meta.dirname, 'test/doubles');

export default defineConfig({
  resolve: {
    alias: {
      // Next.js server APIs only work inside a running Next.js server: use test doubles.
      'next/headers': path.join(doubles, 'next-headers.ts'),
      'server-only': path.join(doubles, 'empty.ts'),
      '@': src,
    },
  },
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['test/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
  },
});
