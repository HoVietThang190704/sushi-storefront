import type { NextConfig } from "next";
import path from "path";

const workspaceRoot =
  process.env.DOCKER_BUILD === "1"
    ? __dirname
    : path.resolve(__dirname, "../../");

const nextConfig: NextConfig = {
  ...(process.env.DOCKER_BUILD === "1"
    ? { output: "standalone", outputFileTracingRoot: workspaceRoot }
    : {}),
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [60, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/api/:path*`,
      },
    ];
  },
  turbopack: {
    root: workspaceRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
