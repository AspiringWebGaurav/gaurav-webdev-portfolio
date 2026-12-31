import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(process.cwd());

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  devIndicators: false,
  allowedDevOrigins: ["192.168.0.154", "localhost"],
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
  experimental: {
    optimizePackageImports: ["motion", "lucide-react", "react-icons"],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
