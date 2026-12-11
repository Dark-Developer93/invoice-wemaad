import type { Locale } from "@/i18n/config";
import { formatCurrency } from "@/lib/formatCurrency";
import {
  calculateInvoiceTotals,
  type DiscountType,
  type InvoiceItem,
  type InvoiceTotals,
} from "@/lib/invoiceItems";
import { getEmailMessages } from "@/lib/email/getEmailMessages";
import type { Currency } from "@/types";
import type { InvoiceEmailAmountLine } from "@/types";

export function buildInvoiceEmailAmountBreakdown({
  items,
  taxRate,
  taxLabel,
  discountType,
  discountValue,
  currency,
  locale,
  totals: providedTotals,
}: {
  items: Array<Pick<InvoiceItem, "quantity" | "rate">>;
  taxRate?: number | null;
  taxLabel?: string | null;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  currency: string;
  locale: Locale;
  totals?: InvoiceTotals;
}): InvoiceEmailAmountLine[] {
  const totals =
    providedTotals ??
    calculateInvoiceTotals({
      items,
      taxRate,
      discountType,
      discountValue,
    });

  // Legacy invoices with no discount/tax: skip breakdown so emails stay compact.
  if (totals.discountAmount <= 0 && totals.taxAmount <= 0) {
    return [];
  }

  const t = getEmailMessages(locale);
  const cur = currency as Currency;
  const lines: InvoiceEmailAmountLine[] = [
    {
      label: t.subtotal,
      value: formatCurrency({ amount: totals.subtotal, currency: cur, locale }),
    },
  ];

  if (totals.discountAmount > 0) {
    const pct =
      discountType === "PERCENTAGE" && Number(discountValue) > 0
        ? ` (${Number(discountValue)}%)`
        : "";
    lines.push({
      label: `${t.discount}${pct}`,
      value: `−${formatCurrency({
        amount: totals.discountAmount,
        currency: cur,
        locale,
      })}`,
    });
  }

  if (totals.taxAmount > 0) {
    const rate = Number(taxRate ?? 0);
    const label = taxLabel?.trim() || t.tax;
    const rateSuffix = rate > 0 ? ` (${rate}%)` : "";
    lines.push({
      label: `${label}${rateSuffix}`,
      value: formatCurrency({
        amount: totals.taxAmount,
        currency: cur,
        locale,
      }),
    });
  }

  return lines;
}
