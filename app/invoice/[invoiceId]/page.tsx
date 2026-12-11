import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ClaimPaidForm } from "@/components/payment-claim/ClaimPaidForm";
import { buttonVariants } from "@/components/ui/button";
import { InvoiceDocumentView } from "@/components/invoice-template/InvoiceDocumentView";
import { loadInvoiceForSignedLink } from "@/lib/invoicePdf";
import { getInvoicePdfUrl, verifyInvoiceToken } from "@/lib/urls";
import { createActionToken } from "@/lib/actionTokens";
import { cn } from "@/lib/utils";
import { isLocale, localeDirection, type Locale } from "@/i18n/config";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";
import { accentForBranding } from "@/lib/branding";

export const metadata = {
  title: "Invoice | WeMaAd Invoice",
  robots: { index: false, follow: false },
};

export default async function PublicInvoiceSharePage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<{ token?: string; claimToken?: string }>;
}) {
  const { invoiceId } = await params;
  const sp = await searchParams;
  const token = sp.token ?? "";
  const verification = verifyInvoiceToken(invoiceId, token);
  const t = await getTranslations("ShareInvoice");
  const ti = await getTranslations("InvoiceAmounts");
  const ts = await getTranslations("Status");
  const tt = await getTranslations("InvoiceTemplates");

  if (!verification.valid) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-4 py-16">
        <h1 className="font-display text-2xl tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">
          {verification.reason === "expired" ? t("invalidLink") : t("invalidLink")}
        </p>
      </main>
    );
  }

  const invoice = await loadInvoiceForSignedLink(invoiceId);
  if (!invoice) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-4 py-16">
        <h1 className="font-display text-2xl tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("invalidLink")}</p>
      </main>
    );
  }

  const locale: Locale = isLocale(invoice.language) ? invoice.language : "en";
  const pdfUrl = getInvoicePdfUrl(invoiceId);
  const claimToken =
    sp.claimToken || createActionToken(invoiceId, "payment_claim");

  const planConfig = await getPlanConfig(
    (invoice.User?.plan ?? "FREE") as PlanType
  );
  const showCustomBranding = planConfig.customBranding;
  const accent = accentForBranding(
    showCustomBranding,
    invoice.User?.brandAccentColor
  );
  const showLogo =
    showCustomBranding && Boolean(invoice.User?.companyLogoUrl);

  return (
    <main
      className="mx-auto min-h-[70vh] max-w-3xl px-4 py-12"
      lang={locale}
      dir={localeDirection(locale)}
    >
      <InvoiceDocumentView
        invoice={{
          ...invoice,
          total: Number(invoice.total),
          items: invoice.items,
        }}
        locale={locale}
        branding={{
          accentColor: accent,
          logoUrl: invoice.User?.companyLogoUrl,
          showLogo,
        }}
        labels={{
          invoice: t("title"),
          from: t("from"),
          to: t("to"),
          invoiceNumber: tt("invoiceNumber"),
          date: tt("date"),
          due: t("due"),
          description: tt("description"),
          qty: tt("qty"),
          rate: tt("rate"),
          amount: tt("amount"),
          subtotal: ti("subtotal"),
          discount: ti("discount"),
          tax: ti("tax"),
          total: ti("total"),
          note: tt("note"),
          paid: ts("paid"),
          pending: ts("pending"),
          overdue: ts("overdue"),
        }}
      />

      <div className="mt-8">
        <Link
          href={pdfUrl}
          className={cn(buttonVariants({ variant: "default" }), "rounded-none")}
          style={
            showCustomBranding
              ? { backgroundColor: accent, borderColor: accent }
              : undefined
          }
          target="_blank"
          rel="noreferrer"
        >
          {t("downloadPdf")}
        </Link>
      </div>

      {invoice.status === "PAID" ? (
        <p className="mt-12 text-sm text-muted-foreground">{t("paidAlready")}</p>
      ) : (
        <section className="mt-12 border border-border bg-card p-6">
          <ClaimPaidForm
            invoiceId={invoice.id}
            shareToken={token}
            claimToken={claimToken}
            alreadyClaimed={!!invoice.clientPaymentClaimedAt}
            alreadyPaid={false}
          />
        </section>
      )}
    </main>
  );
}
