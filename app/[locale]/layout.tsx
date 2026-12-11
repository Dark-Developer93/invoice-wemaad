import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { getBaseUrl } from "@/lib/urls";
import { isLocale, localeDirection, type Locale } from "@/i18n/config";
import {
  pickMessages,
  ROOT_CLIENT_NAMESPACES,
} from "@/i18n/pickMessages";
import { routing } from "@/i18n/routing";
import { barlow, playfair, plexArabic } from "@/app/fonts";
import "../globals.css";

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

const OG_COPY = {
  en: {
    title: "WeMaAd Invoice – Professional Invoicing & Billing Software",
    description:
      "Create, send, and track professional invoices in English or Arabic. Manage clients, automate recurring billing, and get paid faster.",
    twitterDescription:
      "Create, send, and track professional invoices in English or Arabic.",
    imageAlt: "WeMaAd Invoice – Professional invoicing software preview",
    ogLocale: "en_US",
    alternateLocale: ["ar_EG"] as string[],
    image: "/og-en.png",
  },
  ar: {
    title: "وي ماد إنفويس – برنامج فوترة واحتساب احترافي",
    description:
      "أنشئ وأرسل وتابع فواتير احترافية بالعربية أو الإنجليزية. أدر عملاءك، وأتمتة الفوترة المتكررة، واحصل على مستحقاتك أسرع.",
    twitterDescription:
      "أنشئ وأرسل وتابع فواتير احترافية بالعربية أو الإنجليزية.",
    imageAlt: "وي ماد إنفويس – معاينة برنامج الفوترة الاحترافي",
    ogLocale: "ar_EG",
    alternateLocale: ["en_US"] as string[],
    image: "/og-ar.png",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const copy = OG_COPY[locale];
  const ogImage = {
    url: copy.image,
    width: 1200,
    height: 630,
    alt: copy.imageAlt,
  };

  return {
    metadataBase: new URL(getBaseUrl()),
    title: {
      default: copy.title,
      template: locale === "ar" ? "%s | وي ماد إنفويس" : "%s | WeMaAd Invoice",
    },
    description: copy.description,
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
      locale: copy.ogLocale,
      alternateLocale: copy.alternateLocale,
      url: `${getBaseUrl()}/${locale}`,
      siteName: "WeMaAd Invoice",
      title: copy.title,
      description: copy.description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: copy.title,
      description: copy.twitterDescription,
      images: [ogImage],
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
}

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

  const allMessages = await getMessages({ locale });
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
