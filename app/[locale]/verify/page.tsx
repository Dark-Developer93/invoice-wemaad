import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";
import { auth } from "@/lib/auth";
import { redirectLocalized } from "@/lib/i18nRedirect";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Check your email for a magic link to sign in to WeMaAd Invoice.",
  robots: { index: false, follow: false },
};

const Verify = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}) => {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [session, t] = await Promise.all([auth(), getTranslations("Auth")]);

  if (session?.user) {
    return redirectLocalized("/dashboard");
  }

  return (
    <AuthShell localeMode="prefix">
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
