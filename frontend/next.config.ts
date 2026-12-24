import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "overtly-earmuff-quintet.ngrok-free.dev",
    "careerai-pk.loca.lt",
    "*.loca.lt",
  ],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          process.env.NODE_ENV === "development"
            ? "http://127.0.0.1:8000/:path*"
            : "https://careerai-api-ten.vercel.app/:path*",
      },
    ];
  },
};

export default nextConfig;
