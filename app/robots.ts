import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/urls";

const PUBLIC_PATHS = [
  "/",
  "/en",
  "/ar",
  "/en/login",
  "/ar/login",
  "/en/privacy",
  "/ar/privacy",
  "/en/terms",
  "/ar/terms",
  "/login",
  "/privacy",
  "/terms",
];
const PRIVATE_PATHS = [
  "/dashboard/",
  "/admin/",
  "/api/",
  "/onboarding",
  "/verify",
  "/en/dashboard/",
  "/ar/dashboard/",
  "/en/admin/",
  "/ar/admin/",
  "/en/onboarding",
  "/ar/onboarding",
];

const AI_USER_AGENTS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Amazonbot",
  "Bytespider",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_PATHS,
        disallow: PRIVATE_PATHS,
      },
      ...AI_USER_AGENTS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_PATHS,
        disallow: PRIVATE_PATHS,
      })),
    ],
    sitemap: `${getBaseUrl()}/sitemap.xml`,
  };
}
