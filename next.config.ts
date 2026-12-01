import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { staleTimes: { static: 30 } },
};

export default nextConfig;
