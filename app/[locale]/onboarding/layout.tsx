import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import {
  ONBOARDING_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Get Started",
  description: "Set up your WeMaAd Invoice account to start creating professional invoices.",
  robots: { index: false, follow: false },
};

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [localeRaw, allMessages] = await Promise.all([getLocale(), getMessages()]);
  const locale = localeRaw as Locale;
  const messages = pickMessages(allMessages, [...ONBOARDING_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
