import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";

import Features from "@/components/features/Features";
import Hero from "@/components/hero/Hero";
import Navbar from "@/components/navbar/Navbar";
import PricingSection from "@/components/pricing/PricingSection";
import ContactSection from "@/components/contact/ContactSection";
import Footer from "@/components/footer/Footer";
import { getBaseUrl } from "@/lib/urls";
import { getPlanConfigs } from "@/lib/planConfig";
import { PLAN_ORDER, PLAN_NAMES } from "@/lib/plans";
import {
  MARKETING_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/i18n/config";

const SITE_URL = getBaseUrl();

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const dynamic = "force-static";
export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: "WeMaAd Invoice – Professional Invoicing & Billing Software",
    description:
      "Create, send, and track professional invoices in English or Arabic. WeMaAd Invoice helps freelancers and small businesses manage clients, automate recurring billing, and get paid faster.",
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        ar: "/ar",
        "x-default": "/en",
      },
    },
  };
}

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "WeMaAd Invoice",
      description:
        "Professional invoicing and billing software for freelancers and small businesses — English and Arabic.",
      inLanguage: ["en-US", "ar-EG"],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "WeMaAd Invoice",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "Create, send, and track professional invoices in English or Arabic.",
      featureList: [
        "Invoice creation and management",
        "Client management",
        "Recurring invoices",
        "Financial reports and analytics",
        "Email invoice delivery",
        "PDF export (English & Arabic)",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free plan available",
      },
      screenshot: `${SITE_URL}/hero.png`,
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "WeMaAd",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
    },
  ],
};

const Home = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}) => {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [allMessages, planConfigs] = await Promise.all([
    getMessages({ locale }),
    getPlanConfigs(),
  ]);
  const messages = pickMessages(allMessages, [...MARKETING_CLIENT_NAMESPACES]);

  const plans = PLAN_ORDER.map((plan) => ({
    plan,
    title: PLAN_NAMES[plan],
    ...planConfigs[plan],
  }));

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="min-h-screen bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <main className="relative w-full max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
          <Navbar />
          <div className="max-w-full overflow-x-hidden">
            <section id="hero">
              <Hero />
            </section>
            <section id="features">
              <Features />
            </section>
            <section id="pricing">
              <PricingSection plans={plans} />
            </section>
            <section id="contact">
              <ContactSection />
            </section>
          </div>
        </main>

        <Footer />
      </div>
    </NextIntlClientProvider>
  );
};

export default Home;
