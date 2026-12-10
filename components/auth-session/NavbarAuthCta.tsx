"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useClientSession } from "@/components/auth-session/useClientSession";
import { Link } from "@/i18n/navigation";

export function NavbarAuthCta() {
  const t = useTranslations("Nav");
  const status = useClientSession();
  const isAuthenticated = status === "authenticated";

  if (status === "loading") {
    return (
      <Button
        className="rounded-none uppercase tracking-wider text-xs h-9 px-4 opacity-50"
        disabled
      >
        {t("createInvoice")}
      </Button>
    );
  }

  if (isAuthenticated) {
    return (
      <Button asChild className="rounded-none uppercase tracking-wider text-xs h-9 px-4">
        <Link href="/dashboard">{t("dashboard")}</Link>
      </Button>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="hidden sm:inline text-xs uppercase tracking-[0.18em] hover:underline underline-offset-4"
      >
        {t("login")}
      </Link>
      <Button asChild className="rounded-none uppercase tracking-wider text-xs h-9 px-4">
        <Link href="/login">{t("createInvoice")}</Link>
      </Button>
    </>
  );
}
