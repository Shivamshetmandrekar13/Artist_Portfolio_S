import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Let phones/tablets on the home network load the dev server (npm run dev:mobile)
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    // AVIF first (smallest), WebP fallback for browsers without it.
    formats: ["image/avif", "image/webp"],
    // Keep optimized copies for 30 days; the files in /public/assets rarely change.
    minimumCacheTTL: 2592000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        // Allow blob: preview URLs in dev
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
