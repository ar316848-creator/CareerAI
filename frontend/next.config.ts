import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["overtly-earmuff-quintet.ngrok-free.dev"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://127.0.0.1:8000/:path*",
      },
    ];
  },
};

export default nextConfig;
