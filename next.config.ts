import type { NextConfig } from "next";

import { resolveTileConfig } from "./lib/map/tiles";
import { buildSecurityHeaders } from "./lib/security/headers";

const isDev = process.env.NODE_ENV === "development";

// The map tile server is the only third-party image origin (Decision D-02).
const tiles = resolveTileConfig({
  tileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  apiKey: process.env.NEXT_PUBLIC_MAP_API_KEY,
  isDevelopment: isDev,
});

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
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders({ isDev, imageOrigins: tiles ? [tiles.origin] : [] }),
      },
    ];
  },
};

export default nextConfig;
