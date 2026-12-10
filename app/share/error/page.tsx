import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";

export const metadata: Metadata = {
  title: "Invoice Link",
  description: "This invoice share link could not be opened.",
  robots: { index: false, follow: false },
};

type ShareReason = "expired" | "invalid" | "notFound";

function normalizeReason(value: string | undefined): ShareReason {
  if (value === "expired") return "expired";
  if (value === "notFound") return "notFound";
  return "invalid";
}

export default async function ShareErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const params = await searchParams;
  const reason = normalizeReason(params.reason);
  const t = await getTranslations("ShareError");

  const copy =
    reason === "expired"
      ? {
          title: t("expiredTitle"),
          body: t("expiredBody"),
          detail: t("expiredDetail"),
          tone: "warning" as const,
        }
      : reason === "notFound"
        ? {
            title: t("notFoundTitle"),
            body: t("notFoundBody"),
            detail: undefined,
            tone: "default" as const,
          }
        : {
            title: t("invalidTitle"),
            body: t("invalidBody"),
            detail: t("invalidDetail"),
            tone: "destructive" as const,
          };

  return (
    <AuthShell>
      <StatusPage
        title={copy.title}
        description={copy.body}
        detail={copy.detail}
        primaryHref="/"
        primaryLabel={t("ctaHome")}
        tone={copy.tone}
      />
    </AuthShell>
  );
}
