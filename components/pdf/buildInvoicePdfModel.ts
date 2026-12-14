import { formatCurrency } from "@/lib/formatCurrency";
import {
  calculateInvoiceTotals,
  parseInvoiceItems,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";
import type { InvoiceWithRelations } from "@/lib/invoicePdf";
import {
  getDisplayInvoiceStatus,
  getInvoiceDueDate,
} from "@/lib/invoiceStatus";
import { pdfText } from "@/lib/pdfArabic";
import type { Locale } from "@/i18n/config";
import { Currency } from "@/types";
import {
  accentForBranding,
  isPdfSafeLogoSrc,
} from "@/lib/branding";
import {
  INVOICE_PDF_LABELS,
  type InvoicePdfLabels,
} from "@/components/pdf/invoicePdfLabels";

export type InvoicePdfModel = {
  invoice: InvoiceWithRelations;
  showCustomBranding: boolean;
  language: Locale;
  isAr: boolean;
  L: InvoicePdfLabels;
  t: (value: string | null | undefined) => string;
  items: ReturnType<typeof parseInvoiceItems>;
  totals: ReturnType<typeof calculateInvoiceTotals>;
  taxRate: number;
  discountValue: number;
  taxLineLabel: string;
  invoiceDate: string;
  formattedDueDate: string;
  displayStatus: ReturnType<typeof getDisplayInvoiceStatus>;
  statusLabel: string;
  brandName: string;
  showLogo: boolean;
  showStamp: boolean;
  accentColor: string;
  money: (amount: number) => string;
};

export function buildInvoicePdfModel(
  invoice: InvoiceWithRelations,
  showCustomBranding = false
): InvoicePdfModel {
  const language = (invoice.language === "ar" ? "ar" : "en") as Locale;
  const isAr = language === "ar";
  const L = INVOICE_PDF_LABELS[language];
  const items = parseInvoiceItems(invoice.items);
  const taxDiscount = taxDiscountFromRecord(invoice);
  const totals = calculateInvoiceTotals({ items, ...taxDiscount });
  const taxRate = Number(invoice.taxRate ?? 0);
  const discountValue = Number(invoice.discountValue ?? 0);
  const taxLineLabel = invoice.taxLabel?.trim() || L.tax;
  const t = (value: string | null | undefined) => pdfText(value, language);

  const invoiceDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(new Date(invoice.date));

  const due = getInvoiceDueDate(invoice);
  const formattedDueDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(due);
  const displayStatus = getDisplayInvoiceStatus(invoice);
  const statusLabel =
    displayStatus === "PAID"
      ? L.statusPaid
      : displayStatus === "OVERDUE"
        ? L.statusOverdue
        : L.statusPending;

  const brandName =
    invoice.User?.companyName || (isAr ? "وي ماد" : "WeMaAd");
  const logoSrc = invoice.User?.companyLogoUrl ?? null;
  const stampSrc = invoice.User?.stampsUrl ?? null;
  const showLogo = showCustomBranding && isPdfSafeLogoSrc(logoSrc);
  const showStamp = showCustomBranding && isPdfSafeLogoSrc(stampSrc);
  const accentColor = accentForBranding(
    showCustomBranding,
    invoice.User?.brandAccentColor
  );

  const money = (amount: number) =>
    formatCurrency({
      amount,
      currency: invoice.currency as Currency,
      locale: language,
    });

  return {
    invoice,
    showCustomBranding,
    language,
    isAr,
    L,
    t,
    items,
    totals,
    taxRate,
    discountValue,
    taxLineLabel,
    invoiceDate,
    formattedDueDate,
    displayStatus,
    statusLabel,
    brandName,
    showLogo,
    showStamp,
    accentColor,
    money,
  };
}
