import type { NextConfig } from "next";
import "./src/lib/env/clientEnv";
import { serverEnv } from "./src/lib/env/serverEnv";

let s3Origin = "";
try {
  s3Origin = new URL(serverEnv.S3_ENDPOINT).origin;
} catch {
  s3Origin = "";
}

const isDev = process.env.NODE_ENV === "development";

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${s3Origin ? ` ${s3Origin}` : ""}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspDirectives },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  ...(process.env.NODE_ENV === "production" ?
    [
      {
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      },
    ]
  : []),
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  typedRoutes: true,
  images: {
    // Images are served through authenticated /api/images/[...key] from
    // pre-sized Sharp WebP variants, so bypass server-side /_next/image fetches
    // that omit browser session cookies.
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "52mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/admin/taxonomy",
        destination: "/admin/categories",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      // Client Hints: opt-in to high-entropy User-Agent Client Hints so
      // session metadata (browser name/version, OS name/version, arch) can
      // be captured reliably on session creation.
      {
        source: "/(.*)",
        headers: [
          {
            key: "Accept-CH",
            value:
              "Sec-CH-UA, Sec-CH-UA-Full-Version-List, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version, Sec-CH-UA-Arch, Sec-CH-UA-Bitness, Sec-CH-UA-Mobile, Sec-CH-UA-Model",
          },
          {
            key: "Critical-CH",
            value:
              "Sec-CH-UA-Full-Version-List, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version",
          },
        ],
      },
    ];
  },
  devIndicators: {
    position: "bottom-right",
  },
};

export default nextConfig;
