import { withPayload } from '@payloadcms/next/withPayload';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['pg'],
  experimental: {
    // The studio's Server Actions (docs/architecture/studio-in-admin.md): autosave sends whole
    // top-level fields (the largest migrated one is ~150 KB) and uploads send files of up to
    // 10 MB (src/studio/lib/uploads.ts). The 1 MB default would refuse both. Step 4 moves uploads
    // to Payload's own API.
    serverActions: { bodySizeLimit: '11mb' },
  },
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
