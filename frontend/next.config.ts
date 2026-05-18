import type { NextConfig } from "next";

const authBaseUrl = (
  process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:3000"
).trim();
const authBasePath = (
  process.env.NEXT_PUBLIC_AUTH_BASE_PATH ?? "/api/auth"
).trim();
const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000"
).trim();

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Auth routes
      {
        source: `${authBasePath}/:path*`,
        destination: `${authBaseUrl}${authBasePath}/:path*`,
      },
      // All other API routes (dev proxy — Vercel handles this via vercel.json in prod)
      {
        source: "/api/:path*",
        destination: `${apiBaseUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
