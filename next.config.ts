import type { NextConfig } from "next";

// PAGES=1 produces a fully static export for GitHub Pages (no API routes, middleware or server rendering).
// Default builds target Vercel with the server features enabled.
const pages = process.env.PAGES === "1";
const basePath = pages ? (process.env.PAGES_BASE_PATH ?? "/bidbro") : "";

const nextConfig: NextConfig = {
  // Pages: static export. Otherwise: standalone server bundle for the Cloud Run container.
  ...(pages ? { output: "export" as const, trailingSlash: true } : { output: "standalone" as const }),
  basePath,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC_EXPORT: pages ? "1" : "0" },
};

export default nextConfig;
