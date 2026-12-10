import type { ReactNode } from "react";
import { connection } from "next/server";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { barlow, playfair, plexArabic } from "@/app/fonts";
import { localeDirection, type Locale } from "@/i18n/config";
import {
  pickMessages,
  SHARE_CLIENT_NAMESPACES,
} from "@/i18n/pickMessages";
import "../globals.css";

export const dynamic = "force-dynamic";

/**
 * Unprefixed `/invoice/[id]` share/claim shell.
 * Email share links must remain stable (no locale prefix); see `getInvoiceShareUrl`.
 */
export default async function InvoiceShareLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const locale = (await getLocale()) as Locale;
  const allMessages = await getMessages();
  const messages = pickMessages(allMessages, [...SHARE_CLIENT_NAMESPACES]);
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
            {children}
            <Toaster richColors closeButton theme="system" />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
