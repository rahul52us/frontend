import type { NextConfig } from "next";

const isCapacitor = process.env.CAPACITOR_BUILD === 'true';
const appRoot = process.cwd();

const nextConfig: NextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,
  output: isCapacitor ? 'export' : undefined,
  outputFileTracingRoot: appRoot,
  turbopack: {
    root: appRoot,
  },

  images: {
    unoptimized: isCapacitor,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.facebook.com",
        pathname: "/**",
      },
    ],
  },

  async rewrites() {
    if (isCapacitor) {
      return [];
    }
    return [
      {
        source: "/sitemap.xml",
        destination: "/api/sitemap",
      },
      {
        source: "/robots.txt",
        destination: "/api/robots",
      },
    ];
  },
};

export default nextConfig;
