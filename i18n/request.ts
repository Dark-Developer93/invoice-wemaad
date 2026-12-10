import { cookies, headers } from "next/headers";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { LOCALE_COOKIE } from "./config";
import { routing } from "./routing";

async function resolveLocale(requested: string | undefined): Promise<string> {
  if (hasLocale(routing.locales, requested)) {
    return requested;
  }

  // Unprefixed routes (`/auth/*`) have no `[locale]` segment — fall back to
  // the same detection order as middleware: cookie → Accept-Language → default.
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (hasLocale(routing.locales, fromCookie)) {
    return fromCookie;
  }

  const accept = (await headers()).get("accept-language") ?? "";
  const preferred = accept
    .split(",")
    .map((part) => part.trim().split(";")[0]?.toLowerCase())
    .find((tag) => {
      if (!tag) return false;
      if (hasLocale(routing.locales, tag)) return true;
      const base = tag.split("-")[0];
      return hasLocale(routing.locales, base);
    });

  if (preferred) {
    if (hasLocale(routing.locales, preferred)) return preferred;
    const base = preferred.split("-")[0];
    if (hasLocale(routing.locales, base)) return base;
  }

  return routing.defaultLocale;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await resolveLocale(await requestLocale);

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
