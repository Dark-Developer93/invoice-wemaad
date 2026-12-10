import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";
import {
  authErrorPrimaryHref,
  normalizeAuthErrorCode,
  readAuthErrorParam,
  type AuthErrorCode,
} from "@/lib/authErrors";

export const metadata: Metadata = {
  title: "Authentication Error",
  description: "An error occurred during authentication. Please try again.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function errorTone(code: AuthErrorCode): "default" | "warning" | "destructive" {
  switch (code) {
    case "Verification":
      return "warning";
    case "AccessDenied":
    case "Configuration":
      return "destructive";
    case "Default":
      return "default";
    default: {
      const _exhaustive: never = code;
      return _exhaustive;
    }
  }
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [t, params] = await Promise.all([
    getTranslations("Auth"),
    searchParams,
  ]);
  const code = normalizeAuthErrorCode(readAuthErrorParam(params));

  return (
    <AuthShell>
      <StatusPage
        title={t(`errors.${code}.title`)}
        description={t(`errors.${code}.body`)}
        detail={t(`errors.${code}.detail`)}
        primaryHref={authErrorPrimaryHref(code)}
        primaryLabel={t(`errors.${code}.cta`)}
        secondaryHref={code === "Configuration" ? "/login" : "/"}
        secondaryLabel={
          code === "Configuration" ? t("backSignIn") : t("backHome")
        }
        tone={errorTone(code)}
      />
    </AuthShell>
  );
}
