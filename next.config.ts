import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Security agent upgrade: 16.4.2 → 16.4.6
    agentUpgrade: "security",
  },
};

export default nextConfig;
