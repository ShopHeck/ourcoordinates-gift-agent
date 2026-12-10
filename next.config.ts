import type { NextConfig } from "next";
// Store mode: allow embedding on ourcoordinates.com (and the Shopify theme editor preview).
const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy",
      value: "frame-ancestors 'self' https://ourcoordinates.com https://www.ourcoordinates.com https://*.myshopify.com https://admin.shopify.com" }] }];
  },
};
export default nextConfig;
