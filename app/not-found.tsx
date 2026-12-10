import { connection } from "next/server";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { StatusPage } from "@/components/status-page/StatusPage";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { barlow, playfair, plexArabic } from "@/app/fonts";
import { localeDirection, type Locale } from "@/i18n/config";
import { pickMessages } from "@/i18n/pickMessages";
import "./globals.css";

const NOT_FOUND_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "NotFound",
] as const;

/**
 * Root 404. Root layout is a pass-through (html lives under `[locale]` /
 * `/auth` / `/share` / `/invoice`), so this page owns its document shell.
 */
export default async function NotFound() {
  await connection();
  const locale = (await getLocale()) as Locale;
  const [allMessages, t] = await Promise.all([
    getMessages(),
    getTranslations("NotFound"),
  ]);
  const messages = pickMessages(allMessages, [...NOT_FOUND_NAMESPACES]);
  const dir = localeDirection(locale);
  const fontClassName =
    locale === "ar"
      ? `${barlow.variable} ${playfair.variable} ${plexArabic.variable}`
      : `${barlow.variable} ${playfair.variable}`;

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body className={`${fontClassName} font-sans antialiased`}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
          >
            <NextTopLoader color="#1BD8EB" showSpinner={false} />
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
            <Toaster richColors closeButton theme="system" />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
