import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";

export default async function NotFound() {
  const t = await getTranslations("NotFound");

  return (
    <AuthShell>
      <StatusPage
        title={t("title")}
        description={t("body")}
        primaryHref="/"
        primaryLabel={t("cta")}
        secondaryHref="/dashboard"
        secondaryLabel={t("dashboardCta")}
      />
    </AuthShell>
  );
}
