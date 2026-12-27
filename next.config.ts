import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /api/mcp is called cross-origin from bookchaowalit-devhub-frontend's Playground. Without this, the
  // browser blocks reading the response even though the route itself works (see devhub's PRODUCT.md).
  async headers() {
    return [
      {
        source: "/api/mcp",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, Authorization" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Only our own sites may show this app in a frame.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com" },
        ],
      },
    ];
  },
  async redirects() {
    // The old portfolio link page now lives on the main site.
    return [{ source: "/more-projects", destination: "https://bookchaowalit.com/", permanent: true }];
  },
};

export default nextConfig;
