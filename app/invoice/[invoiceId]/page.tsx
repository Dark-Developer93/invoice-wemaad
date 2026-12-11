import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ClaimPaidForm } from "@/components/payment-claim/ClaimPaidForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { loadInvoiceForSignedLink } from "@/lib/invoicePdf";
import {
  getDisplayInvoiceStatus,
  getInvoiceDueDate,
  statusBadgeClass,
} from "@/lib/invoiceStatus";
import { InvoiceAmountBreakdown } from "@/components/invoice-totals/InvoiceAmountBreakdown";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import { parseInvoiceItems } from "@/lib/invoiceItems";
import { getInvoicePdfUrl, verifyInvoiceToken } from "@/lib/urls";
import { createActionToken } from "@/lib/actionTokens";
import { cn } from "@/lib/utils";
import { isLocale, localeDirection, type Locale } from "@/i18n/config";
import { Currency } from "@/types";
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
  const displayStatus = getDisplayInvoiceStatus(invoice);
  const due = getInvoiceDueDate(invoice);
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
      className="mx-auto min-h-[70vh] max-w-2xl px-4 py-12"
      lang={locale}
      dir={localeDirection(locale)}
    >
      <div
        className="-mx-4 mb-8 h-[3px] sm:mx-0"
        style={{ backgroundColor: accent }}
        aria-hidden
      />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          {showLogo ? (
            // eslint-disable-next-line @next/next/no-img-element -- issuer logo
            <img
              src={invoice.User!.companyLogoUrl!}
              alt={invoice.User?.companyName ?? ""}
              className="mb-4 max-h-14 max-w-[11rem] object-contain"
            />
          ) : null}
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {t("title")}
          </p>
          <h1 className="mt-2 font-display text-3xl tracking-tight">
            {invoice.invoiceName}
          </h1>
          <p className="mt-1 tabular-nums text-muted-foreground">
            #{invoice.invoiceNumber}
          </p>
        </div>
        <Badge className={cn("rounded-none", statusBadgeClass(displayStatus))}>
          {displayStatus === "PAID"
            ? ts("paid")
            : displayStatus === "OVERDUE"
              ? ts("overdue")
              : ts("pending")}
        </Badge>
      </div>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="text-sm font-medium text-muted-foreground">{t("from")}</h2>
          <p className="mt-2 text-sm whitespace-pre-line">
            {[invoice.fromName, invoice.fromEmail, invoice.fromAddress]
              .filter(Boolean)
              .join("\n")}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-medium text-muted-foreground">{t("to")}</h2>
          <p className="mt-2 text-sm">
            {invoice.client?.name ?? "—"}
          </p>
        </div>
      </div>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted-foreground">{t("due")}</dt>
          <dd className="mt-1 tabular-nums">{formatDate.long(due, locale)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t("total")}</dt>
          <dd className="mt-1 font-medium tabular-nums">
            {formatCurrency({
              amount: Number(invoice.total),
              currency: invoice.currency as Currency,
              locale,
            })}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t("status")}</dt>
          <dd className="mt-1">
            {displayStatus === "PAID"
              ? ts("paid")
              : displayStatus === "OVERDUE"
                ? ts("overdue")
                : ts("pending")}
          </dd>
        </div>
      </dl>

      <div className="mt-8 flex justify-end border-t border-border pt-6">
        <InvoiceAmountBreakdown
          className="sm:w-1/2"
          items={parseInvoiceItems(invoice.items)}
          currency={invoice.currency as Currency}
          taxRate={invoice.taxRate}
          taxLabel={invoice.taxLabel}
          discountType={invoice.discountType}
          discountValue={invoice.discountValue}
          locale={locale}
          labels={{
            subtotal: ti("subtotal"),
            discount: ti("discount"),
            tax: ti("tax"),
            total: ti("totalWithCurrency", { currency: invoice.currency }),
          }}
        />
      </div>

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
