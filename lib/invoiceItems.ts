import { z } from "zod";

export const invoiceItemSchema = z.object({
  description: z.string().min(1, "Description is required").max(500, "Description is too long"),
  quantity: z.number().min(0.01, "Quantity must be greater than 0").max(100000, "Quantity is too large"),
  rate: z.number().min(0.01, "Rate must be greater than 0").max(9999999, "Rate is too large"),
});

export type InvoiceItem = z.infer<typeof invoiceItemSchema>;

export const discountTypeSchema = z.enum(["NONE", "PERCENTAGE", "FIXED"]);
export type DiscountType = z.infer<typeof discountTypeSchema>;

/** Shared tax / discount fields for invoice + recurring invoice forms. */
export const invoiceTaxDiscountFields = z.object({
  taxRate: z.number().min(0, "Tax rate cannot be negative").max(100, "Tax rate cannot exceed 100%").default(0),
  taxLabel: z.string().max(50, "Tax label is too long").optional().nullable(),
  discountType: discountTypeSchema.default("NONE"),
  discountValue: z.number().min(0, "Discount cannot be negative").default(0),
});

export function refineTaxDiscount(
  data: { discountType: DiscountType; discountValue: number },
  ctx: z.RefinementCtx
) {
  if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Percentage discount cannot exceed 100%",
      path: ["discountValue"],
    });
  }
}

export const invoiceTaxDiscountSchema = invoiceTaxDiscountFields.superRefine(refineTaxDiscount);

// FormData serializes arrays as JSON strings (see lib/toFormData.ts), so accept
// either a parsed array or its JSON-string representation.
export const invoiceItemsSchema = z.preprocess((val) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return [];
    }
  }
  return val;
}, z.array(invoiceItemSchema).min(1, "At least one item is required"));

/** Round to 2 decimal places using banker's-safe half-up via integer cents. */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface InvoiceTotalsInput {
  items: Array<Pick<InvoiceItem, "quantity" | "rate">>;
  taxRate?: number | null;
  discountType?: DiscountType | null;
  discountValue?: number | null;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

/**
 * Subtotal → discount on subtotal → tax on discounted subtotal → grand total.
 * All money amounts are rounded to 2 decimal places to avoid float drift.
 */
export function calculateInvoiceTotals(input: InvoiceTotalsInput): InvoiceTotals {
  const subtotal = roundMoney(
    input.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.rate), 0)
  );

  const discountType = input.discountType ?? "NONE";
  const discountValue = Math.max(0, Number(input.discountValue ?? 0));

  let discountAmount = 0;
  if (discountType === "PERCENTAGE" && discountValue > 0) {
    discountAmount = roundMoney(subtotal * (Math.min(discountValue, 100) / 100));
  } else if (discountType === "FIXED" && discountValue > 0) {
    discountAmount = roundMoney(Math.min(discountValue, subtotal));
  }

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const taxRate = Math.max(0, Math.min(100, Number(input.taxRate ?? 0)));
  const taxAmount = taxRate > 0 ? roundMoney(taxableAmount * (taxRate / 100)) : 0;
  const total = roundMoney(taxableAmount + taxAmount);

  return { subtotal, discountAmount, taxableAmount, taxAmount, total };
}

/** Line-items-only total (legacy). Prefer calculateInvoiceTotals when tax/discount apply. */
export function calculateInvoiceTotal(
  items: Array<Pick<InvoiceItem, "quantity" | "rate">>,
  options?: Omit<InvoiceTotalsInput, "items">
): number {
  return calculateInvoiceTotals({ items, ...options }).total;
}

// Invoice/RecurringInvoice store items as a JSON column (Prisma.JsonValue),
// so any value read back from the DB needs this guard before use as InvoiceItem[].
export function parseInvoiceItems(value: unknown): InvoiceItem[] {
  return Array.isArray(value) ? (value as unknown as InvoiceItem[]) : [];
}

/** Normalize DB Decimal / null tax-discount fields for calculations. */
export function taxDiscountFromRecord(record: {
  taxRate?: unknown;
  discountType?: unknown;
  discountValue?: unknown;
}): Pick<InvoiceTotalsInput, "taxRate" | "discountType" | "discountValue"> {
  const rawType = record.discountType;
  const discountType: DiscountType =
    rawType === "PERCENTAGE" || rawType === "FIXED" || rawType === "NONE"
      ? rawType
      : "NONE";
  return {
    taxRate: Number(record.taxRate ?? 0),
    discountType,
    discountValue: Number(record.discountValue ?? 0),
  };
}
