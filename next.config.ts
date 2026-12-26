import type { NextConfig } from "next";

const isCapacitor = process.env.CAPACITOR_BUILD === 'true';
const appRoot = process.cwd();

const nextConfig: NextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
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
    const backendApiBase = (
      process.env.NEXT_PUBLIC_BACKEND_URL || "https://bussinesssahayata-backend.vercel.app/api"
    ).replace(/\/+$/, "");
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
      fallback: [],
    };
  },
};

export default nextConfig;
