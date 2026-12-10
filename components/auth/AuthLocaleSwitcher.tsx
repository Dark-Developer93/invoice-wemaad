"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setLocalePreference } from "@/app/actions/locale";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/**
 * Cookie-only locale switcher for unprefixed `/auth/*` pages.
 * next-intl's router would invent `/{locale}/auth/...` paths that do not exist.
 */
export function AuthLocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function switchTo(next: Locale) {
    if (next === locale || pending) return;
    startTransition(async () => {
      await setLocalePreference(next);
      router.refresh();
    });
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
