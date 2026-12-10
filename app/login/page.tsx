import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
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
import type { Locale } from "@/i18n/config";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to your WeMaAd Invoice account to manage invoices, clients, and billing.",
  robots: { index: false, follow: false },
};

const LoginPage = async () => {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  const [localeRaw, allMessages, t] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("Auth"),
  ]);
  const locale = localeRaw as Locale;
  const messages = pickMessages(allMessages, [...AUTH_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AuthShell>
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
