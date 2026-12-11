"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";

import { setLocalePreference } from "@/app/actions/locale";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function switchTo(next: Locale) {
    if (next === locale || pending) return;
    // Navigate first so dir/lang swap feels instant; persist preference in
    // the background (cookie + optional user row) without blocking the UI.
    startTransition(() => {
      router.replace(pathname, { locale: next });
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
