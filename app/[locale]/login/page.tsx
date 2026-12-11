import type { Metadata } from "next";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { BrandMark } from "@/components/brand/BrandMark";
import { LoginAuthRedirect } from "@/components/auth-session/LoginAuthRedirect";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AUTH_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/i18n/config";
import { LoginForm } from "./LoginForm";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const dynamic = "force-static";
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to your WeMaAd Invoice account to manage invoices, clients, and billing.",
  robots: { index: false, follow: false },
};

const LoginPage = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}) => {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [allMessages, t] = await Promise.all([
    getMessages({ locale }),
    getTranslations({ locale, namespace: "Auth" }),
  ]);
  const messages = pickMessages(allMessages, [...AUTH_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LoginAuthRedirect />
      <AuthShell localeMode="prefix">
        <Card className="max-w-sm w-full rounded-none border-border shadow-none animate-fade-up">
          <CardHeader>
            <BrandMark className="mb-4" />
            <CardTitle className="font-display text-2xl tracking-tight">
              {t("loginTitle")}
            </CardTitle>
            <CardDescription>{t("loginDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </AuthShell>
    </NextIntlClientProvider>
  );
};

export default LoginPage;
