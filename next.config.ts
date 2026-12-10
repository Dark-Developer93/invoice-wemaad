import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const STATIC_ASSET_CACHE =
  "public, max-age=31536000, immutable";

const nextConfig: NextConfig = {
  // pdfkit 0.21 (via @react-pdf/renderer) loads standard fonts with a runtime
  // require that Next's file tracer misses — include them so Vercel serverless
  // bundles can resolve Helvetica etc. for invoice PDF generation.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/llms.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/llms-full.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/:path*\\.(png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf)",
        headers: [
          {
            key: "Cache-Control",
            value: STATIC_ASSET_CACHE,
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: STATIC_ASSET_CACHE,
          },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: STATIC_ASSET_CACHE,
          },
        ],
      },
    ];
  },
  async redirects() {
    // Apex/www redirects must not hardcode *.vercel.app. When NEXT_PUBLIC_APP_URL
    // is set to a custom domain, redirect the www host to the configured origin.
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) return [];

    try {
      const url = new URL(appUrl);
      const host = url.host;
      if (host.startsWith("www.")) return [];

      return [
        {
          source: "/:path*",
          has: [{ type: "host", value: `www.${host}` }],
          destination: `${url.origin}/:path*`,
          permanent: true,
        },
      ];
    } catch {
      return [];
    }
  },
};

export default withNextIntl(nextConfig);
