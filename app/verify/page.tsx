import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Check your email for a magic link to sign in to WeMaAd Invoice.",
  robots: { index: false, follow: false },
};

const Verify = async () => {
  const [session, t] = await Promise.all([auth(), getTranslations("Auth")]);

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <AuthShell>
      <StatusPage
        title={t("checkEmail")}
        description={t("sentDescription")}
        detail={t("checkSpam")}
        primaryHref="/"
        primaryLabel={t("backHome")}
        secondaryHref="/login"
        secondaryLabel={t("backSignIn")}
        tone="warning"
      />
    </AuthShell>
  );
};

export default Verify;
