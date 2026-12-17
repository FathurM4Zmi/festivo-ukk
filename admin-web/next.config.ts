import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Repo ini berisi 2 package (root + admin-web), arahkan tracing ke folder ini.
  outputFileTracingRoot: process.cwd(),
  // Sembunyikan badge dev agar tidak menutupi pemutar musik di landing.
  devIndicators: false,
};

export default nextConfig;
