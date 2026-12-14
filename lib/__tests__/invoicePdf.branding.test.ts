import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@react-pdf/renderer", () => ({
  pdf: vi.fn(() => ({
    toBlob: async () => new Blob([new Uint8Array([1, 2, 3])]),
  })),
}));

vi.mock("@/components/pdf/InvoicePDF", () => ({
  InvoicePDF: vi.fn(() => null),
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfig: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {
    invoice: { findUnique: vi.fn() },
  },
}));

import { pdf } from "@react-pdf/renderer";
import { InvoicePDF } from "@/components/pdf/InvoicePDF";
import { getPlanConfig } from "@/lib/planConfig";
import { renderInvoicePDF, type InvoiceWithRelations } from "../invoicePdf";

const mockPdf = vi.mocked(pdf);
const mockGetPlanConfig = vi.mocked(getPlanConfig);

const invoice = {
  id: "inv-1",
  User: {
    plan: "FREE",
    companyName: "Acme",
    companyEmail: "a@b.c",
    companyAddress: "Cairo",
    companyTaxId: null,
    companyLogoUrl:
      "https://abc.public.blob.vercel-storage.com/branding/u/logo.png",
    brandAccentColor: "#0F766E",
    stampsUrl:
      "https://abc.public.blob.vercel-storage.com/branding/u/stamp.png",
    bankName: null,
    bankAccountName: null,
    bankAccountNumber: null,
    bankSwiftCode: null,
    bankIBAN: null,
    bankAddress: null,
  },
} as unknown as InvoiceWithRelations;

beforeEach(() => {
  vi.clearAllMocks();
  mockPdf.mockReturnValue({
    toBlob: async () => new Blob([new Uint8Array([1, 2, 3])]),
  } as never);
});

describe("renderInvoicePDF custom branding gate", () => {
  it("does not render logo/stamp when customBranding is false", async () => {
    mockGetPlanConfig.mockResolvedValue({ customBranding: false } as never);

    await renderInvoicePDF(invoice);

    expect(mockGetPlanConfig).toHaveBeenCalledWith("FREE");
    expect(mockPdf).toHaveBeenCalledTimes(1);
    const element = mockPdf.mock.calls[0][0] as React.ReactElement<{
      showCustomBranding?: boolean;
    }>;
    expect(element.type).toBe(InvoicePDF);
    expect(element.props.showCustomBranding).toBe(false);
  });

  it("allows logo/stamp when customBranding is true", async () => {
    mockGetPlanConfig.mockResolvedValue({ customBranding: true } as never);
    const proInvoice = {
      ...invoice,
      User: { ...invoice.User!, plan: "PRO" },
    } as InvoiceWithRelations;

    await renderInvoicePDF(proInvoice);

    expect(mockGetPlanConfig).toHaveBeenCalledWith("PRO");
    const element = mockPdf.mock.calls[0][0] as React.ReactElement<{
      showCustomBranding?: boolean;
    }>;
    expect(element.props.showCustomBranding).toBe(true);
  });
});
