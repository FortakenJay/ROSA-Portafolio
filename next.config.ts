import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  experimental: {
    // The stylesheet is small (Tailwind, about 8 KB compressed). Sending it inside the HTML saves a round trip
    // before the first paint, which matters most for first-time visitors on a phone.
    inlineCss: true,
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
