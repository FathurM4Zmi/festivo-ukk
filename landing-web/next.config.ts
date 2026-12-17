import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Landing page standalone, pisah dari admin-web.
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
};

export default nextConfig;
