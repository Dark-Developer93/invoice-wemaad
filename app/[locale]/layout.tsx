import type { Metadata, Viewport } from "next";
import { Barlow, Playfair_Display, IBM_Plex_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { getBaseUrl } from "@/lib/urls";
import { localeDirection, type Locale } from "@/i18n/config";
import {
  pickMessages,
  ROOT_CLIENT_NAMESPACES,
} from "@/i18n/pickMessages";
import { routing } from "@/i18n/routing";
import "../globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2EDE3" },
    { media: "(prefers-color-scheme: dark)", color: "#151921" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: "WeMaAd Invoice – Professional Invoicing & Billing Software",
    template: "%s | WeMaAd Invoice",
  },
  description:
    "Create, send, and track professional invoices in English or Arabic. WeMaAd Invoice helps freelancers and small businesses manage clients, automate recurring billing, and get paid faster.",
  keywords: [
    "invoice software",
    "online invoicing",
    "billing software",
    "Arabic invoices",
    "EGP invoicing",
    "invoice generator",
    "recurring invoices",
    "WeMaAd Invoice",
  ],
  authors: [{ name: "WeMaAd" }],
  creator: "WeMaAd",
  publisher: "WeMaAd",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["ar_EG"],
    url: getBaseUrl(),
    siteName: "WeMaAd Invoice",
    title: "WeMaAd Invoice – Professional Invoicing & Billing Software",
    description:
      "Create, send, and track professional invoices in English or Arabic. Manage clients, automate recurring billing, and get paid faster.",
    images: [
      {
        url: "/hero.png",
        width: 1200,
        height: 630,
        alt: "WeMaAd Invoice – Professional Invoicing Software",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WeMaAd Invoice – Professional Invoicing & Billing Software",
    description:
      "Create, send, and track professional invoices in English or Arabic.",
    images: ["/hero.png"],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  other: {
    "llms-txt": `${getBaseUrl()}/llms.txt`,
    "llms-full-txt": `${getBaseUrl()}/llms-full.txt`,
  },
};

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) {
    notFound();
  }
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const allMessages = await getMessages();
  const messages = pickMessages(allMessages, [...ROOT_CLIENT_NAMESPACES]);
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
