import React from "react";
import { describe, expect, it } from "vitest";
import { createRequire } from "module";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePDF } from "@/components/pdf/InvoicePDF";
import {
  containsPresentationForms,
  isLogicalArabicText,
  pdfText,
  prepareArabicForPdf,
} from "@/lib/pdfArabic";
import type { InvoiceWithRelations } from "@/lib/invoicePdf";

const require = createRequire(import.meta.url);

const arabicInvoice = {
  id: "pdf-ar-test",
  invoiceName: "فاتورة استشارة",
  total: 18000,
  status: "PAID" as const,
  date: new Date("2026-03-10"),
  dueDate: 14,
  fromName: "استوديو وي ماد",
  fromEmail: "billing@wemaad.net",
  fromAddress: "القاهرة، مصر",
  currency: "EGP",
  invoiceNumber: 59,
  invoiceNote: null,
  language: "ar",
  items: [
    { description: "هوية بصرية", quantity: 1, rate: 8000 },
    { description: "صفحة هبوط", quantity: 1, rate: 10000 },
  ],
  clientId: "c1",
  recurringInvoiceId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  userId: "u1",
  User: {
    plan: "PRO",
    companyName: "استوديو وي ماد",
    companyEmail: "billing@wemaad.net",
    companyAddress: "القاهرة، مصر",
    companyTaxId: "123-456",
    companyLogoUrl: null,
    brandAccentColor: null,
    stampsUrl: null,
    bankName: "البنك التجاري الدولي",
    bankAccountName: "استوديو وي ماد",
    bankAccountNumber: "100200300",
    bankSwiftCode: "CIBEEGCX",
    bankIBAN: "EG380010000000000000000000000",
    bankAddress: null,
  },
  client: {
    name: "استوديو النيل",
    contactPersons: [{ email: "omar@nilestudio.test" }],
    addresses: [
      {
        street: "ميدان التحرير",
        city: "القاهرة",
        state: null,
        country: "مصر",
        zipCode: "11511",
      },
    ],
  },
} as unknown as InvoiceWithRelations;

describe("InvoicePDF Arabic shaping", () => {
  it("keeps invoice strings logical (no manual reshape/bidi)", () => {
    const samples = [
      "فاتورة",
      "استوديو النيل",
      "هوية بصرية",
      "صفحة هبوط",
      "القاهرة، مصر",
      "EGP 18,000.00 مع الضريبة",
    ];

    for (const sample of samples) {
      expect(pdfText(sample, "ar")).toBe(sample);
      expect(prepareArabicForPdf(sample)).toBe(sample);
      expect(isLogicalArabicText(sample)).toBe(true);
      expect(containsPresentationForms(sample)).toBe(false);
    }

    const reshaper = require("arabic-persian-reshaper") as {
      ArabicShaper: { convertArabic: (t: string) => string };
    };
    const broken = reshaper.ArabicShaper.convertArabic("فاتورة");
    expect(containsPresentationForms(broken)).toBe(true);
    expect(pdfText(broken, "ar")).toBe(broken); // identity — call sites must pass logical text
  });

  it("renders a full Arabic invoice (client, items, totals) without textkit crash", async () => {
    const buf = Buffer.from(
      // InvoicePDF returns a Document; cast past react-pdf's DocumentProps check.
      await renderToBuffer(
        React.createElement(InvoicePDF, {
          invoice: arabicInvoice,
        }) as never
      )
    );

    expect(buf.byteLength).toBeGreaterThan(5_000);
    expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  }, 30_000);
});
