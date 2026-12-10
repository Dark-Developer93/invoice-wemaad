import { getTranslations, getLocale } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { HeroInvoiceCard } from "@/components/hero/HeroInvoiceCard";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";

export default async function Hero() {
  const t = await getTranslations("Hero");
  const ti = await getTranslations("HeroInvoice");
  const locale = (await getLocale()) as Locale;

  const labels = {
    invoice: ti("invoice"),
    billTo: ti("billTo"),
    invoiceNo: ti("invoiceNo"),
    date: ti("date"),
    due: ti("due"),
    description: ti("description"),
    qty: ti("qty"),
    rate: ti("rate"),
    amount: ti("amount"),
    total: ti("total"),
    paid: ti("paid"),
  };

  return (
    <section className="relative grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center py-10 md:py-16 lg:py-20">
      <div className="animate-fade-up">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight text-foreground max-w-xl">
          {t("headline")}
        </h1>
        <div className="press-rule-cyan mt-4 mb-5" />
        <p
          className="font-display text-xl sm:text-2xl text-foreground/80 mb-4"
          dir={locale === "ar" ? "ltr" : "rtl"}
          lang={locale === "ar" ? "en" : "ar"}
        >
          {locale === "ar"
            ? "Professional invoice. Get paid anywhere."
            : "فاتورة احترافية. تُدفع في أي مكان."}
        </p>
<p className="max-w-md text-base text-muted-foreground leading-relaxed">
          {t("description")}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg" className="rounded-none uppercase tracking-wider px-8 h-12">
            <Link href="/login">{t("cta")}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-none uppercase tracking-wider px-8 h-12 border-foreground/30"
          >
            <Link href="/#pricing">{t("secondaryCta")}</Link>
          </Button>
        </div>
      </div>

      <div className="relative min-h-[340px] sm:min-h-[400px] flex items-center justify-center animate-slide-in [animation-delay:120ms]">
        <div className="absolute inset-0 opacity-[0.35] bg-[radial-gradient(circle_at_70%_40%,hsl(var(--brand-tint)),transparent_55%)] pointer-events-none" />
        <HeroInvoiceCard
          dir="ltr"
          brand="WeMaAd"
          labels={labels}
          client="Nile Studio"
          address="12 Kasr El Nil St, Cairo"
          invoiceNo="WM-2026-058"
          date="10 Mar 2026"
          due="24 Mar 2026"
          items={[
            { description: "Brand identity", qty: "1", rate: "8,000", amount: "8,000" },
            { description: "Landing page", qty: "1", rate: "10,000", amount: "10,000" },
          ]}
          total="EGP 18,000.00"
          className="z-20 -rotate-2 translate-x-[-8%] sm:translate-x-[-12%]"
        />
        <HeroInvoiceCard
          dir="rtl"
          brand="وي ماد"
          labels={{
            invoice: "فاتورة",
            billTo: "فاتورة إلى",
            invoiceNo: "رقم",
            date: "التاريخ",
            due: "الاستحقاق",
            description: "الوصف",
            qty: "كمية",
            rate: "سعر",
            amount: "مبلغ",
            total: "الإجمالي",
            paid: "مدفوعة",
          }}
          client="استوديو النيل"
          address="١٢ قصر النيل، القاهرة"
          invoiceNo="WM-2026-058"
          date="١٠ مارس ٢٠٢٦"
          due="٢٤ مارس ٢٠٢٦"
          items={[
            { description: "هوية بصرية", qty: "1", rate: "8,000", amount: "8,000" },
            { description: "صفحة هبوط", qty: "1", rate: "10,000", amount: "10,000" },
          ]}
          total="١٨٬٠٠٠٫٠٠ ج.م"
          className="absolute z-10 rotate-3 translate-x-[18%] sm:translate-x-[22%] opacity-95 scale-[0.96]"
        />
      </div>
    </section>
  );
}
