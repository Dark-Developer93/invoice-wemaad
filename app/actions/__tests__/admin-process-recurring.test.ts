import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
  requireAdmin: vi.fn(),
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

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockProcess = vi.mocked(processRecurringInvoices);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("adminProcessRecurringInvoices", () => {
  it("requires an admin session before running the job", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("Unauthorized"));

    await expect(adminProcessRecurringInvoices()).rejects.toThrow("Unauthorized");
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("runs the job after requireAdmin succeeds", async () => {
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
