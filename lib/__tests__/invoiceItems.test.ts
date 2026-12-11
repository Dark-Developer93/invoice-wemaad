import { describe, expect, it } from "vitest";

import {
  calculateInvoiceTotal,
  calculateInvoiceTotals,
  roundMoney,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";

describe("roundMoney", () => {
  it("rounds half-up to two decimals", () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(10.999)).toBe(11);
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });

  it("returns 0 for non-finite values", () => {
    expect(roundMoney(Number.NaN)).toBe(0);
    expect(roundMoney(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("calculateInvoiceTotals", () => {
  const items = [
    { quantity: 2, rate: 50 },
    { quantity: 1, rate: 25.5 },
  ];

  it("computes subtotal as the only amount when tax and discount are absent", () => {
    const totals = calculateInvoiceTotals({ items });
    expect(totals).toEqual({
      subtotal: 125.5,
      discountAmount: 0,
      taxableAmount: 125.5,
      taxAmount: 0,
      total: 125.5,
    });
  });

  it("applies percentage discount before tax", () => {
    // subtotal 100 → 10% off = 90 → 14% VAT = 12.6 → total 102.6
    const totals = calculateInvoiceTotals({
      items: [{ quantity: 1, rate: 100 }],
      discountType: "PERCENTAGE",
      discountValue: 10,
      taxRate: 14,
    });
    expect(totals.subtotal).toBe(100);
    expect(totals.discountAmount).toBe(10);
    expect(totals.taxableAmount).toBe(90);
    expect(totals.taxAmount).toBe(12.6);
    expect(totals.total).toBe(102.6);
  });

  it("applies fixed discount before tax and clamps to subtotal", () => {
    const totals = calculateInvoiceTotals({
      items: [{ quantity: 1, rate: 80 }],
      discountType: "FIXED",
      discountValue: 30,
      taxRate: 10,
    });
    expect(totals.discountAmount).toBe(30);
    expect(totals.taxableAmount).toBe(50);
    expect(totals.taxAmount).toBe(5);
    expect(totals.total).toBe(55);

    const overDiscount = calculateInvoiceTotals({
      items: [{ quantity: 1, rate: 40 }],
      discountType: "FIXED",
      discountValue: 100,
      taxRate: 5,
    });
    expect(overDiscount.discountAmount).toBe(40);
    expect(overDiscount.taxableAmount).toBe(0);
    expect(overDiscount.taxAmount).toBe(0);
    expect(overDiscount.total).toBe(0);
  });

  it("treats NONE / missing discount as zero and ignores discountValue", () => {
    const totals = calculateInvoiceTotals({
      items: [{ quantity: 1, rate: 100 }],
      discountType: "NONE",
      discountValue: 25,
      taxRate: 0,
    });
    expect(totals.discountAmount).toBe(0);
    expect(totals.total).toBe(100);
  });

  it("handles zero tax rate and zero discount", () => {
    const totals = calculateInvoiceTotals({
      items: [{ quantity: 3, rate: 10 }],
      taxRate: 0,
      discountType: "PERCENTAGE",
      discountValue: 0,
    });
    expect(totals.total).toBe(30);
    expect(totals.taxAmount).toBe(0);
    expect(totals.discountAmount).toBe(0);
  });

  it("rounds line-item products to avoid float drift", () => {
    // 0.1 * 3 = 0.30000000000000004 without rounding
    const totals = calculateInvoiceTotals({
      items: [{ quantity: 3, rate: 0.1 }],
      taxRate: 14,
    });
    expect(totals.subtotal).toBe(0.3);
    expect(totals.taxAmount).toBe(0.04);
    expect(totals.total).toBe(0.34);
  });

  it("is backwards compatible with legacy invoices (no tax/discount fields)", () => {
    expect(calculateInvoiceTotal([{ quantity: 2, rate: 49.99 }])).toBe(99.98);
    expect(
      calculateInvoiceTotals({
        items: [{ quantity: 2, rate: 49.99 }],
        ...taxDiscountFromRecord({}),
      }).total
    ).toBe(99.98);
  });
});

describe("taxDiscountFromRecord", () => {
  it("normalizes Decimal-like and nullish DB values", () => {
    expect(
      taxDiscountFromRecord({
        taxRate: { toString: () => "14" },
        discountType: "PERCENTAGE",
        discountValue: "5.5",
      })
    ).toEqual({
      taxRate: 14,
      discountType: "PERCENTAGE",
      discountValue: 5.5,
    });

    expect(taxDiscountFromRecord({ discountType: "bogus" })).toEqual({
      taxRate: 0,
      discountType: "NONE",
      discountValue: 0,
    });
  });
});
