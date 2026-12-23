import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "overtly-earmuff-quintet.ngrok-free.dev",
    "careerai-pk.loca.lt",
    "*.loca.lt",
  ],
  async rewrites() {
    return process.env.NODE_ENV === "development"
      ? [
          {
            source: "/api/:path*",
            destination: "http://127.0.0.1:8000/:path*",
          },
        ]
      : [];
  },
};

export default nextConfig;
