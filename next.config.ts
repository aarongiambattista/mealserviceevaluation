import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.BUILD_STANDALONE === "true" ? { output: "standalone" } : {}),
  serverExternalPackages: ["tesseract.js"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.kroger.com" },
      { protocol: "https", hostname: "images.openfoodfacts.org" },
    ],
  },
};

export default nextConfig;
