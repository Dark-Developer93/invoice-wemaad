"use client";

import { useTranslations } from "next-intl";

import { useClientSession } from "@/components/auth-session/useClientSession";
import { Link } from "@/i18n/navigation";

export function FooterAccountLinks() {
  const t = useTranslations("Footer");
  const status = useClientSession();

  if (status === "loading" || status === "unauthenticated") {
    return (
      <>
        <li>
          <Link href="/login" className="hover:text-foreground transition-colors">
            {t("signIn")}
          </Link>
        </li>
        <li>
          <Link href="/login" className="hover:text-foreground transition-colors">
            {t("getStarted")}
          </Link>
        </li>
      </>
    );
  }

  return (
    <li>
      <Link href="/dashboard" className="hover:text-foreground transition-colors">
        Dashboard
      </Link>
    </li>
  );
}

export function FooterManageLinks() {
  const t = useTranslations("Footer");
  const status = useClientSession();

  if (status !== "authenticated") return null;

  return (
    <div>
      <h4 className="text-xs uppercase tracking-[0.18em] mb-3">{t("manage")}</h4>
      <ul className="space-y-2 text-sm text-muted-foreground">
        <li>
          <Link
            href="/dashboard/invoices"
            className="hover:text-foreground transition-colors"
          >
            Invoices
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/clients"
            className="hover:text-foreground transition-colors"
          >
            Clients
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/recurring-invoices"
            className="hover:text-foreground transition-colors"
          >
            Recurring
          </Link>
        </li>
      </ul>
    </div>
  );
}
