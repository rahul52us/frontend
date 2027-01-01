import type { NextConfig } from "next";

const isCapacitor = process.env.CAPACITOR_BUILD === 'true';
const appRoot = process.cwd();

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.0.140", "192.168.0.135"],
  reactStrictMode: false,
  poweredByHeader: false,
  // The round "N" button of dev mode covered the bottom menu on phone sizes
  devIndicators: false,
  compress: true,
  output: isCapacitor ? 'export' : undefined,
  outputFileTracingRoot: appRoot,
  experimental: {
    optimizePackageImports: [
      "@chakra-ui/react",
      "@chakra-ui/icons",
      "react-icons",
      "framer-motion",
    ],
  },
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

  async headers() {
    if (isCapacitor) {
      return [];
    }
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },

  async rewrites() {
    if (isCapacitor) {
      return [];
    }
    const rawBackendUrl = (
      process.env.NEXT_PUBLIC_BACKEND_URL || "https://bussinesssahayata-backend.vercel.app/api"
    ).replace(/\/+$/, "");
    const backendApiBase = rawBackendUrl.includes(":3000/api")
      ? "http://127.0.0.1:8500/api"
      : rawBackendUrl;
    const socialCrawlerPattern =
      ".*(WhatsApp|facebookexternalhit|Facebot|TelegramBot|Twitterbot|LinkedInBot|Slackbot|Discordbot).*";

    return {
      beforeFiles: [
        {
          source: "/product",
          has: [
            {
              type: "header",
              key: "user-agent",
              value: socialCrawlerPattern,
            },
          ],
          destination: `${backendApiBase}/share/og?type=product`,
        },
        {
          source: "/shop-details",
          has: [
            {
              type: "header",
              key: "user-agent",
              value: socialCrawlerPattern,
            },
          ],
          destination: `${backendApiBase}/share/og?type=shop`,
        },
        {
          source: "/track",
          has: [
            {
              type: "header",
              key: "user-agent",
              value: socialCrawlerPattern,
            },
          ],
          destination: `${backendApiBase}/share/og?type=track`,
        },
      ],
      afterFiles: [
        {
          source: "/sitemap.xml",
          destination: "/api/sitemap",
        },
        {
          source: "/robots.txt",
          destination: "/api/robots",
        },
      ],
      fallback: [
        {
          source: "/api/:path*",
          destination: `${backendApiBase}/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
