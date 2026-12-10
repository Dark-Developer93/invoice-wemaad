import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, subDays } from "date-fns";

vi.mock("@/lib/env", () => ({
  env: {
    AUTH_SECRET: "a".repeat(32),
    NEXT_PUBLIC_APP_URL: "https://example.com",
  },
}));

vi.mock("@/lib/db", () => ({
  default: {
    user: { findMany: vi.fn() },
    invoice: { findMany: vi.fn(), update: vi.fn() },
    reminderLog: { findUnique: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/usage", () => ({
  getUserUsage: vi.fn(),
  isEmailLimitOk: vi.fn(),
}));

vi.mock("@/lib/email/invoice", () => ({
  dispatchInvoiceEmail: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
}));

import prisma from "@/lib/db";
import { getUserUsage, isEmailLimitOk } from "@/lib/usage";
import { dispatchInvoiceEmail } from "@/lib/email/invoice";
import { processAutoReminders } from "../processAutoReminders";

const mockUsers = vi.mocked(prisma.user.findMany);
const mockInvoices = vi.mocked(prisma.invoice.findMany);
const mockTx = vi.mocked(prisma.$transaction);
const mockUsage = vi.mocked(getUserUsage);
const mockLimitOk = vi.mocked(isEmailLimitOk);
const mockDispatch = vi.mocked(dispatchInvoiceEmail);

describe("processAutoReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsage.mockResolvedValue({
      plan: "FREE",
      invoicesThisMonth: 0,
      emailsThisMonth: 0,
      invoiceLimit: 10,
      emailLimit: 20,
    } as never);
    mockLimitOk.mockReturnValue(true);
  });

  it("skips when email limit is reached", async () => {
    const due = new Date("2026-06-10T12:00:00Z");
    mockUsers.mockResolvedValue([
      { id: "u1", autoReminderSteps: [0] },
    ] as never);
    mockInvoices.mockResolvedValue([
      {
        id: "inv-1",
        status: "PENDING",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: false,
        invoiceNumber: 1,
        total: 50,
        currency: "USD",
        language: "en",
        client: {
          name: "Client",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [],
      },
    ] as never);
    mockLimitOk.mockReturnValue(false);

    const result = await processAutoReminders(due);
    expect(result.skippedAtLimit).toBe(1);
    expect(result.processed).toBe(0);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("does not send a duplicate step (idempotent)", async () => {
    const due = new Date("2026-06-10T12:00:00Z");
    mockUsers.mockResolvedValue([
      { id: "u1", autoReminderSteps: [0] },
    ] as never);
    mockInvoices.mockResolvedValue([
      {
        id: "inv-1",
        status: "PENDING",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: false,
        invoiceNumber: 1,
        total: 50,
        currency: "USD",
        language: "en",
        client: {
          name: "Client",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [{ step: 0 }],
      },
    ] as never);

    const result = await processAutoReminders(due);
    expect(result.skippedIneligible).toBeGreaterThanOrEqual(1);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("stops for paid invoices and paused claims", async () => {
    const due = new Date("2026-06-10T12:00:00Z");
    mockUsers.mockResolvedValue([
      { id: "u1", autoReminderSteps: [0] },
    ] as never);
    mockInvoices.mockResolvedValue([
      {
        id: "inv-paid",
        status: "PAID",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: false,
        invoiceNumber: 1,
        total: 50,
        currency: "USD",
        language: "en",
        client: {
          name: "Client",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [],
      },
      {
        id: "inv-paused",
        status: "PENDING",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: true,
        invoiceNumber: 2,
        total: 50,
        currency: "USD",
        language: "en",
        client: {
          name: "Client",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [],
      },
    ] as never);

    const result = await processAutoReminders(due);
    expect(result.processed).toBe(0);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("sends a matching step and records the log", async () => {
    const due = new Date("2026-06-10T12:00:00Z");
    mockUsers.mockResolvedValue([
      { id: "u1", autoReminderSteps: [0, 3] },
    ] as never);
    mockInvoices.mockResolvedValue([
      {
        id: "inv-1",
        userId: "u1",
        status: "PENDING",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: false,
        invoiceNumber: 7,
        total: 99,
        currency: "EGP",
        language: "ar",
        client: {
          name: "عميل",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [],
      },
    ] as never);

    mockTx.mockImplementation(async (fn) =>
      fn({
        reminderLog: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({}),
        },
        invoice: {
          update: vi.fn().mockResolvedValue({}),
        },
      } as never)
    );

    const result = await processAutoReminders(due);
    expect(result.processed).toBe(1);
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        templateName: "reminderInvoice",
        invoiceId: "inv-1",
        language: "ar",
        claimPaidLink: expect.stringContaining("claimToken="),
      })
    );
  });

  it("does not send on non-matching days", async () => {
    const due = new Date("2026-06-10T12:00:00Z");
    mockUsers.mockResolvedValue([
      { id: "u1", autoReminderSteps: [0] },
    ] as never);
    mockInvoices.mockResolvedValue([
      {
        id: "inv-1",
        status: "PENDING",
        date: subDays(due, 14),
        dueDate: 14,
        autoRemindDisabled: false,
        remindersPaused: false,
        invoiceNumber: 1,
        total: 50,
        currency: "USD",
        language: "en",
        client: {
          name: "Client",
          contactPersons: [{ email: "c@example.com" }],
        },
        reminderLogs: [],
      },
    ] as never);

    const result = await processAutoReminders(addDays(due, 1));
    expect(result.processed).toBe(0);
    expect(mockDispatch).not.toHaveBeenCalled();
  });
});
