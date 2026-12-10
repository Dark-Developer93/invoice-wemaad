import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    AUTH_SECRET: "a".repeat(32),
    NEXT_PUBLIC_APP_URL: "https://example.com",
    EMAIL_FROM: "from@example.com",
    EMAIL_SERVER_HOST: "localhost",
    EMAIL_SERVER_PORT: 1025,
    EMAIL_SERVER_USER: "u",
    EMAIL_SERVER_PASSWORD: "p",
  },
}));

vi.mock("@/lib/db", () => ({
  default: {
    invoice: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/email/paymentClaim", () => ({
  notifyIssuerOfPaymentClaim: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue(true),
}));

import prisma from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { createActionToken } from "@/lib/actionTokens";
import { notifyIssuerOfPaymentClaim } from "@/lib/email/paymentClaim";
import {
  claimInvoiceAlreadyPaid,
  confirmClientPaymentClaim,
  resumeInvoiceReminders,
} from "../paymentClaims";

const mockFind = vi.mocked(prisma.invoice.findUnique);
const mockUpdate = vi.mocked(prisma.invoice.update);
const mockUpdateMany = vi.mocked(prisma.invoice.updateMany);
const mockNotif = vi.mocked(prisma.notification.create);
const mockRate = vi.mocked(checkRateLimit);
const mockNotify = vi.mocked(notifyIssuerOfPaymentClaim);

describe("claimInvoiceAlreadyPaid", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRate.mockResolvedValue(true);
    mockNotif.mockResolvedValue({} as never);
    mockUpdate.mockResolvedValue({} as never);
  });

  it("rejects invalid tokens", async () => {
    const result = await claimInvoiceAlreadyPaid({
      invoiceId: "inv-1",
      claimToken: "bad",
      rateLimitKey: "1.1.1.1",
    });
    expect(result).toEqual({ ok: false, error: "invalid_token" });
  });

  it("rate-limits abuse", async () => {
    mockRate.mockResolvedValueOnce(false);
    const result = await claimInvoiceAlreadyPaid({
      invoiceId: "inv-1",
      claimToken: createActionToken("inv-1", "payment_claim"),
      rateLimitKey: "1.1.1.1",
    });
    expect(result).toEqual({ ok: false, error: "rate_limited" });
  });

  it("pauses reminders, notifies the invoice issuer only, and does not mark paid", async () => {
    mockFind.mockResolvedValue({
      id: "inv-1",
      userId: "issuer-1",
      status: "PENDING",
      invoiceNumber: 42,
      invoiceName: "Work",
      total: 100,
      currency: "USD",
      language: "en",
      clientPaymentClaimedAt: null,
      client: { name: "Client Co" },
      User: {
        id: "issuer-1",
        email: "issuer@example.com",
        firstName: "Ada",
        locale: "en",
      },
    } as never);

    const token = createActionToken("inv-1", "payment_claim");
    const result = await claimInvoiceAlreadyPaid({
      invoiceId: "inv-1",
      claimToken: token,
      note: "Paid via bank",
      rateLimitKey: "1.1.1.1",
    });

    expect(result).toEqual({ ok: true, alreadyClaimed: false });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "inv-1" },
        data: expect.objectContaining({
          remindersPaused: true,
          clientPaymentClaimNote: "Paid via bank",
        }),
      })
    );
    expect(mockUpdate.mock.calls[0][0].data).not.toHaveProperty("status", "PAID");
    expect(mockNotify).toHaveBeenCalledWith(
      expect.objectContaining({
        issuerEmail: "issuer@example.com",
        clientName: "Client Co",
      })
    );
    expect(mockNotif).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "issuer-1" }),
      })
    );
  });

  it("is idempotent when already claimed", async () => {
    mockFind.mockResolvedValue({
      id: "inv-1",
      userId: "issuer-1",
      status: "PENDING",
      invoiceNumber: 42,
      invoiceName: "Work",
      total: 100,
      currency: "USD",
      language: "en",
      clientPaymentClaimedAt: new Date(),
      client: { name: "Client Co" },
      User: {
        id: "issuer-1",
        email: "issuer@example.com",
        firstName: "Ada",
        locale: "en",
      },
    } as never);

    const result = await claimInvoiceAlreadyPaid({
      invoiceId: "inv-1",
      claimToken: createActionToken("inv-1", "payment_claim"),
      rateLimitKey: "1.1.1.1",
    });
    expect(result).toEqual({ ok: true, alreadyClaimed: true });
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe("issuer confirm / resume", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("confirmClientPaymentClaim marks paid for the issuer", async () => {
    mockUpdateMany.mockResolvedValue({ count: 1 });
    await expect(confirmClientPaymentClaim("issuer-1", "inv-1")).resolves.toEqual({
      ok: true,
    });
    expect(mockUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: "issuer-1", id: "inv-1" }),
        data: expect.objectContaining({ status: "PAID" }),
      })
    );
  });

  it("resumeInvoiceReminders clears pause and claim", async () => {
    mockUpdateMany.mockResolvedValue({ count: 1 });
    await expect(resumeInvoiceReminders("issuer-1", "inv-1")).resolves.toEqual({
      ok: true,
    });
    expect(mockUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          remindersPaused: false,
          clientPaymentClaimedAt: null,
        }),
      })
    );
  });
});
