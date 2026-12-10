import { defineRouting } from "next-intl/routing";

import { defaultLocale, locales } from "./config";

/**
 * Locale strategy (PR B):
 * - Public + app UI routes are locale-prefixed: `/en/...`, `/ar/...`.
 * - API routes (`/api/...`), sitemap, robots, and static assets stay unprefixed.
 * - Unprefixed page URLs redirect via middleware (cookie → Accept-Language → default).
 * - Dashboard/admin share the same prefix so `<html lang/dir>` can be static per locale.
 */
export const routing = defineRouting({
  locales: [...locales],
  defaultLocale,
  localePrefix: "always",
  localeCookie: {
    name: "NEXT_LOCALE",
    maxAge: 60 * 60 * 24 * 365,
  },
});
