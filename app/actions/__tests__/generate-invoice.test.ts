import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/invoicePdf", () => ({
  loadOwnedInvoiceForPdf: vi.fn(),
  renderInvoicePDF: vi.fn(),
}));

import { auth } from "@/lib/auth";
import { loadOwnedInvoiceForPdf, renderInvoicePDF } from "@/lib/invoicePdf";
import { generateInvoicePDF } from "../generate-invoice";

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockLoadOwned = vi.mocked(loadOwnedInvoiceForPdf);
const mockRenderPDF = vi.mocked(renderInvoicePDF);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("generateInvoicePDF (server action)", () => {
  it("rejects callers without a session", async () => {
    mockAuth.mockResolvedValue(null);

    await expect(generateInvoicePDF("inv-1")).rejects.toThrow("Unauthorized");
    expect(mockLoadOwned).not.toHaveBeenCalled();
  });

  it("scopes the lookup to the caller's own invoices", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    const invoice = { id: "inv-1" } as Awaited<ReturnType<typeof loadOwnedInvoiceForPdf>>;
    mockLoadOwned.mockResolvedValue(invoice);
    mockRenderPDF.mockResolvedValue(new ArrayBuffer(8));

    await generateInvoicePDF("inv-1");

    expect(mockLoadOwned).toHaveBeenCalledWith("inv-1", "user-1");
    expect(mockRenderPDF).toHaveBeenCalledWith(invoice);
  });

  // Regression: this action used to accept a `skipAuthCheck` argument. Server
  // action arguments are client-controlled, so any logged-in user could pass
  // `true` and download another user's invoice PDF.
  it("ignores extra client-supplied arguments and still enforces ownership", async () => {
    mockAuth.mockResolvedValue({ user: { id: "attacker" } });
    mockLoadOwned.mockResolvedValue(null);

    const callWithExtraArg = generateInvoicePDF as unknown as (
      id: string,
      skip: boolean
    ) => Promise<ArrayBuffer>;
    await expect(callWithExtraArg("victim-invoice", true)).rejects.toThrow(
      "Invoice not found"
    );

    expect(mockLoadOwned).toHaveBeenCalledWith("victim-invoice", "attacker");
    expect(mockRenderPDF).not.toHaveBeenCalled();
  });
});
