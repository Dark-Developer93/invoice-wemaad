"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setLocalePreference } from "@/app/actions/locale";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Cookie-only locale switcher for unprefixed `/auth/*` pages.
 * next-intl's router would invent `/{locale}/auth/...` paths that do not exist.
 *
 * Sets the cookie client-side immediately so `router.refresh()` picks up the
 * new locale without waiting on a blocking server action round-trip.
 */
export function AuthLocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function switchTo(next: Locale) {
    if (next === locale || pending) return;
    const maxAge = 60 * 60 * 24 * 365;
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=${maxAge};samesite=lax`;
    startTransition(() => {
      router.refresh();
    });
    void setLocalePreference(next);
  }

  return (
    <div
      className={cn(
        "inline-flex items-center border border-border text-xs uppercase tracking-wider",
        className,
      )}
      role="group"
      aria-label={t("label")}
    >
      <button
        type="button"
        disabled={pending}
        onClick={() => switchTo("en")}
        className={cn(
          "px-2.5 py-1.5 transition-colors",
          locale === "en"
            ? "bg-primary text-primary-foreground"
            : "hover:bg-muted",
        )}
      >
        EN
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => switchTo("ar")}
        className={cn(
          "px-2.5 py-1.5 transition-colors border-s border-border",
          locale === "ar"
            ? "bg-primary text-primary-foreground"
            : "hover:bg-muted",
        )}
      >
        ع
      </button>
    </div>
  );
}
