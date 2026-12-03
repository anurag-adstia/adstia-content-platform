import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "a.storyblok.com",
      },
    ],
    localPatterns: [
      {
        pathname: "/api/proxy-image",
      },
      {
        // Payload media uploads
        pathname: "/api/media/file/**",
      },
    ],
  },
  serverExternalPackages: ["pg"],
  webpack: (config, { isServer }) => {
    // Required by Payload: resolve .js imports to their TS sources
    config.resolve.extensionAlias = {
      ".cjs": [".cts", ".cjs"],
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        dns: false,
        net: false,
        tls: false,
        pg: false,
        "pg-native": false,
      };
    }
    return config;
  },
  turbopack: {
    // Stub Node-only modules in browser bundles only. Server code (Payload,
    // pg, ws) must keep resolving the real modules.
    resolveAlias: {
      dns: { browser: "./src/lib/empty-module.ts" },
      fs: { browser: "./src/lib/empty-module.ts" },
      net: { browser: "./src/lib/empty-module.ts" },
      tls: { browser: "./src/lib/empty-module.ts" },
      pg: { browser: "./src/lib/empty-module.ts" },
    },
  },
  async redirects() {
    return [
      { source: "/how-home-insurance-rates-are-calculated", destination: "/homeowners-insurance/how-home-insurance-rates-are-calculated", permanent: true },
      { source: "/how-car-insurance-rates-are-calculated", destination: "/car-insurance/how-car-insurance-rates-are-calculated", permanent: true },
      { source: "/health-insurance-plan-types-explained", destination: "/health-insurance/health-insurance-plan-types-explained", permanent: true },
      { source: "/car-insurance-discounts-2025", destination: "/car-insurance/car-insurance-discounts", permanent: true },
      { source: "/compare-home-insurance-quotes", destination: "/homeowners-insurance/compare-home-insurance-quotes", permanent: true },
      { source: "/compare-health-insurance-plans-2025", destination: "/health-insurance/compare-health-insurance-plans", permanent: true },
      { source: "/compare-car-insurance", destination: "/car-insurance/compare-car-insurance", permanent: true },
      { source: "/car-insurance-for-different-driver-profiles", destination: "/car-insurance/car-insurance-for-different-driver-profiles", permanent: true },
      { source: "/car-insurance-comparison-by-provider", destination: "/car-insurance/car-insurance-comparison-by-provider", permanent: true },
      { source: "/best-home-insurance-providers", destination: "/homeowners-insurance/best-home-insurance-providers", permanent: true },
      { source: "/best-car-insurance-companies-in-2025-2", destination: "/car-insurance/best-car-insurance-companies", permanent: true },
      { source: "/types-of-homeowners-insurance-ho-1-to-ho-8", destination: "/homeowners-insurance/types-of-homeowners-insurance-ho-1-to-ho-8", permanent: true },
      { source: "/types-of-car-insurance-coverage", destination: "/car-insurance/types-of-car-insurance-coverage", permanent: true },
      { source: "/homepage", destination: "/", permanent: true },
      { source: "/best-car-insurance-companies-in-2025", destination: "/car-insurance/best-car-insurance-companies", permanent: true },
      { source: "/terms", destination: "/terms-condition", permanent: true },
    ];
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
