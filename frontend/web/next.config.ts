import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    // Every CMS image is served through /api/proxy-image?url=… (src/utils/proxyImage.ts), so
    // next/image must accept that local path with a query string.
    localPatterns: [{ pathname: '/api/proxy-image' }],
  },
  async headers() {
    // PDF.js's worker and data files (scripts/copy-pdfjs.ts): the folder is named after the
    // version, so a file never changes.
    return [
      {
        source: '/pdfjs/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
  async rewrites() {
    // Google HTML verification files, served per site from its SEO settings.
    return [
      {
        source: '/:file(google[0-9a-f]+\\.html)',
        destination: '/api/site-verification/:file',
      },
      // The File block's PDFs: /files/<media id>/<name>.pdf. Page addresses never end in .pdf.
      {
        source: '/files/:id(\\d{1,12})/:name([^/]+\\.[pP][dD][fF])',
        destination: '/api/files/:id/:name',
      },
    ];
  },
};

export default nextConfig;
