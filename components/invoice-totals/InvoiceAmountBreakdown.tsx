import type { Locale } from "@/i18n/config";
import { formatCurrency } from "@/lib/formatCurrency";
import {
  calculateInvoiceTotals,
  InvoiceItem,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";
import { cn } from "@/lib/utils";
import { Currency } from "@/types";

export type InvoiceAmountBreakdownLabels = {
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
};

type InvoiceAmountBreakdownProps = {
  items: InvoiceItem[];
  currency: Currency;
  taxRate?: unknown;
  taxLabel?: string | null;
  discountType?: unknown;
  discountValue?: unknown;
  locale?: Locale;
  labels: InvoiceAmountBreakdownLabels;
  className?: string;
};

export function InvoiceAmountBreakdown({
  items,
  currency,
  taxRate,
  taxLabel,
  discountType,
  discountValue,
  locale,
  labels,
  className,
}: InvoiceAmountBreakdownProps) {
  const totals = calculateInvoiceTotals({
    items,
    ...taxDiscountFromRecord({ taxRate, discountType, discountValue }),
  });
  const rate = Number(taxRate ?? 0);
  const discType = discountType === "PERCENTAGE" ? "PERCENTAGE" : discountType;
  const discValue = Number(discountValue ?? 0);
  const taxDisplayLabel = taxLabel?.trim() || labels.tax;

  return (
    <div className={cn("w-full space-y-1", className)}>
      <div className="flex justify-between py-1 text-sm">
        <span>{labels.subtotal}</span>
        <span className="tabular-nums">
          {formatCurrency({ amount: totals.subtotal, currency, locale })}
        </span>
      </div>
      {totals.discountAmount > 0 ? (
        <div className="flex justify-between py-1 text-sm text-muted-foreground">
          <span>
            {labels.discount}
            {discType === "PERCENTAGE" ? ` (${discValue}%)` : ""}
          </span>
          <span className="tabular-nums">
            −
            {formatCurrency({
              amount: totals.discountAmount,
              currency,
              locale,
            })}
          </span>
        </div>
      ) : null}
      {totals.taxAmount > 0 ? (
        <div className="flex justify-between py-1 text-sm text-muted-foreground">
          <span>
            {taxDisplayLabel}
            {rate > 0 ? ` (${rate}%)` : ""}
          </span>
          <span className="tabular-nums">
            {formatCurrency({ amount: totals.taxAmount, currency, locale })}
          </span>
        </div>
      ) : null}
      <div className="flex justify-between border-t py-2 text-sm">
        <span>{labels.total}</span>
        <span className="font-medium tabular-nums">
          {formatCurrency({ amount: totals.total, currency, locale })}
        </span>
      </div>
    </div>
  );
}
