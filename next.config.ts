import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: false,
  },
  serverExternalPackages: ["exceljs", "jspdf"],
};

export default nextConfig;
