import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/usage", () => ({
  getUserUsage: vi.fn(),
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfig: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {
    invoice: { findMany: vi.fn() },
  },
}));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown) => fn,
}));

import { auth } from "@/lib/auth";
import { getUserUsage } from "@/lib/usage";
import { getPlanConfig } from "@/lib/planConfig";
import prisma from "@/lib/db";
import { GET } from "../route";

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockGetUserUsage = vi.mocked(getUserUsage);
const mockGetPlanConfig = vi.mocked(getPlanConfig);
const mockFindMany = vi.mocked(prisma.invoice.findMany);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/dashboard/chart-data", () => {
  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const res = await GET(new Request("http://localhost/api/dashboard/chart-data"));

    expect(res.status).toBe(401);
    expect(mockGetUserUsage).not.toHaveBeenCalled();
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when the plan lacks analytics", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetUserUsage.mockResolvedValue({
      plan: "FREE",
      invoicesThisMonth: 0,
      emailsThisMonth: 0,
      invoiceLimit: 10,
      emailLimit: 20,
    });
    mockGetPlanConfig.mockResolvedValue({
      analytics: false,
    } as never);

    const res = await GET(new Request("http://localhost/api/dashboard/chart-data"));
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/starter/i);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns chart data when analytics is enabled", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetUserUsage.mockResolvedValue({
      plan: "STARTER",
      invoicesThisMonth: 1,
      emailsThisMonth: 0,
      invoiceLimit: 25,
      emailLimit: 50,
    });
    mockGetPlanConfig.mockResolvedValue({
      analytics: true,
    } as never);
    mockFindMany.mockResolvedValue([]);

    const res = await GET(new Request("http://localhost/api/dashboard/chart-data"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual([]);
    expect(mockFindMany).toHaveBeenCalled();
  });
});
