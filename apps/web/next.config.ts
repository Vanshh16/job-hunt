import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GramJS (Telegram client) uses Node APIs; load it as a normal Node package instead of bundling it.
  serverExternalPackages: ["telegram"],
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
