import type { Metadata } from "next";
import { connection } from "next/server";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
import { auth } from "@/lib/auth";
import {
  AUTH_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import { Link } from "@/i18n/navigation";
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
      <div className="relative min-h-screen bg-background">
        <div className="absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="flex justify-end p-4">
          <LocaleSwitcher />
        </div>
        <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 pb-16">
          <Card className="max-w-sm w-full rounded-none border-border shadow-none">
            <CardHeader>
              <Link href="/" className="mb-4 inline-flex border border-foreground px-2 py-1.5 w-fit">
                <span>
                  <span className="font-display text-xs tracking-[0.16em] uppercase block">
                    WeMaAd
                  </span>
                  <span className="font-display text-[10px] tracking-[0.2em] uppercase block opacity-70">
                    Invoice
                  </span>
                </span>
              </Link>
              <CardTitle className="font-display text-2xl tracking-tight">
                {t("loginTitle")}
              </CardTitle>
              <CardDescription>{t("loginDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <LoginForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </NextIntlClientProvider>
  );
};

export default LoginPage;
