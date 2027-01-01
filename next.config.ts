import type { NextConfig } from "next";

// GitHub Pages project sites live under /linux-terminal. Leave this unset for
// local `next dev` and root-hosted static exports so `/` keeps working.
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  devIndicators: false,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
