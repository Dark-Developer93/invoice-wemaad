import { defineRouting } from "next-intl/routing";

import { defaultLocale, locales } from "./config";

/**
 * Locale strategy (PR B):
 * - Public + app UI routes are locale-prefixed: `/en/...`, `/ar/...`.
 * - API routes (`/api/...`), sitemap, robots, and static assets stay unprefixed.
 * - Unprefixed page URLs redirect via middleware to the default locale (no
 *   Accept-Language negotiation — that writes NEXT_LOCALE cookies and prevents
 *   CDN/ISR caching of public HTML).
 * - Dashboard/admin share the same prefix so `<html lang/dir>` can be static per locale.
 *
 * Cookie writes happen only on explicit language switches (LocaleSwitcher /
 * AuthLocaleSwitcher / setLocalePreference), not on every document request.
 */
export const routing = defineRouting({
  locales: [...locales],
  defaultLocale,
  localePrefix: "always",
  localeDetection: false,
  localeCookie: {
    name: "NEXT_LOCALE",
    maxAge: 60 * 60 * 24 * 365,
  },
});
