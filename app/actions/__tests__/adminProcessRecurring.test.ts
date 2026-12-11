import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
  requireAdmin: vi.fn(),
}));

vi.mock("@/lib/team/workspace", () => ({
  requireWorkspace: vi.fn(),
}));

vi.mock("@/lib/processRecurringInvoices", () => ({
  processRecurringInvoices: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {},
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfigs: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

import { requireAdmin } from "@/lib/session";
import { processRecurringInvoices } from "@/lib/processRecurringInvoices";
import { adminProcessRecurringInvoices } from "../admin";
import * as recurringActions from "../recurringInvoices";

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockProcess = vi.mocked(processRecurringInvoices);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("processRecurringInvoices exposure", () => {
  it("is not exported from the user-facing recurringInvoices server-action module", () => {
    expect(
      Object.prototype.hasOwnProperty.call(recurringActions, "processRecurringInvoices")
    ).toBe(false);
  });

  it("adminProcessRecurringInvoices requires an admin session before running", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(adminProcessRecurringInvoices()).rejects.toThrow("NEXT_REDIRECT");
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("adminProcessRecurringInvoices runs the job after requireAdmin succeeds", async () => {
    mockRequireAdmin.mockResolvedValue({ user: { id: "admin-1", isAdmin: true } } as never);
    mockProcess.mockResolvedValue({
      processed: 2,
      skippedAtLimit: 0,
      failed: 0,
      errors: [],
    });

    const result = await adminProcessRecurringInvoices();

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockProcess).toHaveBeenCalledTimes(1);
    expect(result.processed).toBe(2);
  });
});
