import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";

vi.mock("@/lib/env", () => ({
  env: { AUTH_SECRET: "a".repeat(32) },
}));

vi.mock("@/lib/invoicePdf", () => ({
  loadInvoiceForPdf: vi.fn(),
  renderInvoicePDF: vi.fn(),
}));

import { loadInvoiceForPdf, renderInvoicePDF } from "@/lib/invoicePdf";
import { GET } from "../route";

const mockLoadInvoice = vi.mocked(loadInvoiceForPdf);
const mockRenderPDF = vi.mocked(renderInvoicePDF);

const AUTH_SECRET = "a".repeat(32);
const FIXED_NOW = Date.UTC(2026, 0, 15, 12, 0, 0);

function tokenFor(
  invoiceId: string,
  expiresAtUnix: number = Math.floor((FIXED_NOW + 30 * 24 * 60 * 60 * 1000) / 1000)
): string {
  const signature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
  return `${expiresAtUnix}.${signature}`;
}

function makeRequest(invoiceId: string, token?: string): NextRequest {
  const url = new URL(`http://localhost/api/invoice/${invoiceId}`);
  if (token !== undefined) url.searchParams.set("token", token);
  return new NextRequest(url);
}

function callRoute(invoiceId: string, token?: string) {
  return GET(makeRequest(invoiceId, token), {
    params: Promise.resolve({ invoiceId }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Date, "now").mockReturnValue(FIXED_NOW);
});

describe("GET /api/invoice/[invoiceId]", () => {
  it("rejects a request with no token", async () => {
    const res = await callRoute("inv-1");

    expect(res.status).toBe(401);
    expect(mockLoadInvoice).not.toHaveBeenCalled();
    expect(mockRenderPDF).not.toHaveBeenCalled();
  });

  it("rejects a tampered token", async () => {
    const [exp, sig] = tokenFor("inv-1").split(".");
    const tampered = `${exp}.${sig.slice(0, -4)}0000`;
    const res = await callRoute("inv-1", tampered);

    expect(res.status).toBe(401);
    expect(mockLoadInvoice).not.toHaveBeenCalled();
  });

  it("rejects a valid token generated for a different invoice", async () => {
    const tokenForOtherInvoice = tokenFor("inv-OTHER");
    const res = await callRoute("inv-1", tokenForOtherInvoice);

    expect(res.status).toBe(401);
    expect(mockLoadInvoice).not.toHaveBeenCalled();
  });

  it("returns 410 when the token signature is valid but expired", async () => {
    const pastExpiry = Math.floor(FIXED_NOW / 1000) - 60;
    const res = await callRoute("inv-1", tokenFor("inv-1", pastExpiry));
    const body = await res.json();

    expect(res.status).toBe(410);
    expect(body.error).toMatch(/expired/i);
    expect(mockLoadInvoice).not.toHaveBeenCalled();
  });

  it("returns 404 when the token is valid but the invoice no longer exists", async () => {
    mockLoadInvoice.mockResolvedValue(null);

    const res = await callRoute("inv-1", tokenFor("inv-1"));

    expect(res.status).toBe(404);
    expect(mockRenderPDF).not.toHaveBeenCalled();
  });

  it("returns the PDF when the token is valid and the invoice exists", async () => {
    const invoice = { id: "inv-1", invoiceName: "Invoice-1" } as Awaited<
      ReturnType<typeof loadInvoiceForPdf>
    >;
    mockLoadInvoice.mockResolvedValue(invoice);
    mockRenderPDF.mockResolvedValue(new ArrayBuffer(8));

    const res = await callRoute("inv-1", tokenFor("inv-1"));

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(mockLoadInvoice).toHaveBeenCalledWith("inv-1");
    expect(mockRenderPDF).toHaveBeenCalledWith(invoice);
  });

  it("returns 500 and does not leak internals when the DB lookup throws", async () => {
    mockLoadInvoice.mockRejectedValue(new Error("connection reset"));

    const res = await callRoute("inv-1", tokenFor("inv-1"));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toEqual({ error: "Failed to generate invoice" });
  });
});
