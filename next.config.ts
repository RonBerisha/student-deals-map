import type { NextConfig } from "next";

import { buildSecurityHeaders } from "./lib/security/headers";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Explicit per-function caching with 'use cache' / cacheTag / cacheLife (ADR-016).
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: buildSecurityHeaders({ isDev }) }];
  },
};

export default nextConfig;
