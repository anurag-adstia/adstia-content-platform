import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    // Autosave sends whole top-level fields; the largest migrated one is ~150 KB. The 1 MB
    // default would leave a long page unable to save.
    serverActions: { bodySizeLimit: '4mb' },
  },
  async headers() {
    // The studio itself is never framed (the page preview is framed inside it, not the reverse).
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
