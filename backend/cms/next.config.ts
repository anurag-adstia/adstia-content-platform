import { withPayload } from '@payloadcms/next/withPayload';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['pg'],
  // The outbox's SQL migrations, applied at startup (src/background/run.ts).
  outputFileTracingIncludes: { '/*': ['../../packages/ops/migrations/**'] },
  // The studio's Server Actions keep Next's 1 MB body limit: autosave sends only the changed
  // top-level fields (the largest migrated one is ~150 KB), and uploads go to Payload's own
  // /api/media.
  async headers() {
    // The studio is never framed (the page preview is framed inside it, not the reverse).
    return [
      {
        source: '/admin/studio/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
