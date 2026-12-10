import type { Metadata } from "next";
import { connection } from "next/server";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { BrandMark } from "@/components/brand/BrandMark";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import {
  AUTH_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import { redirectLocalized } from "@/lib/i18nRedirect";
import type { Locale } from "@/i18n/config";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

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
  await connection();

  const session = await auth();
  if (session?.user) {
    return redirectLocalized("/dashboard");
  }

  const [allMessages, t] = await Promise.all([
    getMessages(),
    getTranslations("Auth"),
  ]);
  const messages = pickMessages(allMessages, [...AUTH_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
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
