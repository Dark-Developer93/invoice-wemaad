"use client";

import { Control, FieldValues, Path, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/formatCurrency";
import {
  calculateInvoiceTotals,
  DiscountType,
  InvoiceItem,
} from "@/lib/invoiceItems";
import { Currency } from "@/types";

type TotalsFormValues = {
  items: InvoiceItem[];
  taxRate: number;
  taxLabel?: string | null;
  discountType: DiscountType;
  discountValue: number;
};

interface InvoiceTotalsSectionProps<TFieldValues extends FieldValues & TotalsFormValues> {
  control: Control<TFieldValues>;
  currency: Currency;
  labels?: {
    subtotal?: string;
    discount?: string;
    discountType?: string;
    discountValue?: string;
    discountNone?: string;
    discountPercentage?: string;
    discountFixed?: string;
    taxRate?: string;
    taxLabel?: string;
    taxLabelPlaceholder?: string;
    tax?: string;
    total?: string;
  };
}

export function InvoiceTotalsSection<TFieldValues extends FieldValues & TotalsFormValues>({
  control,
  currency,
  labels = {},
}: InvoiceTotalsSectionProps<TFieldValues>) {
  const items = (useWatch({ control, name: "items" as Path<TFieldValues> }) ??
    []) as InvoiceItem[];
  const taxRate = Number(
    useWatch({ control, name: "taxRate" as Path<TFieldValues> }) ?? 0
  );
  const taxLabel =
    (useWatch({ control, name: "taxLabel" as Path<TFieldValues> }) as string | null) ||
    "";
  const discountType = (useWatch({
    control,
    name: "discountType" as Path<TFieldValues>,
  }) ?? "NONE") as DiscountType;
  const discountValue = Number(
    useWatch({ control, name: "discountValue" as Path<TFieldValues> }) ?? 0
  );

  const totals = calculateInvoiceTotals({
    items,
    taxRate,
    discountType,
    discountValue,
  });

  const L = {
    subtotal: labels.subtotal ?? "Subtotal",
    discount: labels.discount ?? "Discount",
    discountType: labels.discountType ?? "Discount type",
    discountValue: labels.discountValue ?? "Discount value",
    discountNone: labels.discountNone ?? "None",
    discountPercentage: labels.discountPercentage ?? "Percentage (%)",
    discountFixed: labels.discountFixed ?? "Fixed amount",
    taxRate: labels.taxRate ?? "Tax / VAT rate (%)",
    taxLabel: labels.taxLabel ?? "Tax label",
    taxLabelPlaceholder: labels.taxLabelPlaceholder ?? "VAT, Tax, …",
    tax: labels.tax ?? (taxLabel.trim() || "Tax"),
    total: labels.total ?? `Total (${currency})`,
  };

  return (
    <div className="mb-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={control}
          name={"discountType" as Path<TFieldValues>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{L.discountType}</FormLabel>
              <Select
                value={field.value || "NONE"}
                onValueChange={field.onChange}
              >
                <FormControl>
                  <SelectTrigger aria-label={L.discountType}>
                    <SelectValue placeholder={L.discountNone} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="NONE">{L.discountNone}</SelectItem>
                  <SelectItem value="PERCENTAGE">{L.discountPercentage}</SelectItem>
                  <SelectItem value="FIXED">{L.discountFixed}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name={"discountValue" as Path<TFieldValues>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{L.discountValue}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  disabled={discountType === "NONE"}
                  placeholder={discountType === "PERCENTAGE" ? "10" : "0.00"}
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "" ? 0 : parseFloat(val) || 0);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name={"taxRate" as Path<TFieldValues>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{L.taxRate}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  max="100"
                  placeholder="14"
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === "" ? 0 : parseFloat(val) || 0);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name={"taxLabel" as Path<TFieldValues>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{L.taxLabel}</FormLabel>
              <FormControl>
                <Input
                  placeholder={L.taxLabelPlaceholder}
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="flex justify-end">
        <div className="w-full sm:w-1/2 md:w-1/3 space-y-1">
          <div className="flex justify-between py-1 text-sm">
            <span>{L.subtotal}</span>
            <span className="tabular-nums">
              {formatCurrency({ amount: totals.subtotal, currency })}
            </span>
          </div>
          {totals.discountAmount > 0 ? (
            <div className="flex justify-between py-1 text-sm text-muted-foreground">
              <span>
                {L.discount}
                {discountType === "PERCENTAGE" ? ` (${discountValue}%)` : ""}
              </span>
              <span className="tabular-nums">
                −{formatCurrency({ amount: totals.discountAmount, currency })}
              </span>
            </div>
          ) : null}
          {totals.taxAmount > 0 ? (
            <div className="flex justify-between py-1 text-sm text-muted-foreground">
              <span>
                {L.tax}
                {taxRate > 0 ? ` (${taxRate}%)` : ""}
              </span>
              <span className="tabular-nums">
                {formatCurrency({ amount: totals.taxAmount, currency })}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between py-2 border-t text-sm">
            <span>{L.total}</span>
            <span className="font-medium underline underline-offset-2 tabular-nums">
              {formatCurrency({ amount: totals.total, currency })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
