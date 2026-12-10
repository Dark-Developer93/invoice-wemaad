import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/urls";
import { routing } from "@/i18n/routing";

const PUBLIC_PATHS = ["", "/login", "/privacy", "/terms"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    for (const path of PUBLIC_PATHS) {
      const urlPath = path === "" ? `/${locale}` : `/${locale}${path}`;
      entries.push({
        url: `${baseUrl}${urlPath}`,
        lastModified: new Date(),
        changeFrequency: path === "" ? "monthly" : "yearly",
        priority: path === "" ? 1 : path === "/login" ? 0.5 : 0.3,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map((alt) => [
              alt,
              `${baseUrl}${path === "" ? `/${alt}` : `/${alt}${path}`}`,
            ]),
          ),
        },
      });
    }
  }

  return entries;
}
